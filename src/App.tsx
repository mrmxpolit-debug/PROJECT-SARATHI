import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Command,
  Compass,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { CompanionView } from './components/CompanionView';
import { GateAuditView } from './components/GateAuditView';
import { GovernanceView } from './components/GovernanceView';
import { ParityMatrixView } from './components/ParityMatrixView';
import { RoadmapView } from './components/RoadmapView';
import { SarathiEmblem } from './components/SarathiEmblem';
import { DEFAULT_PERMISSION_SCOPES } from './data/projectBaseline';
import type {
  ActionProposalClient,
  AuditEntry,
  ChatMessage,
  CompanionPersona,
  HealthStatus,
  MemoryNote,
  OrbState,
  PermissionScope,
  RepoDoc,
  SarathiMode,
  StructuredAssistantPayload,
  WorkspaceView,
} from './types/sarathi';

const CHECKED_STORAGE_KEY = 'sarathi_gate0_local_review_v1';
const THEME_STORAGE_KEY = 'sarathi_theme_v1';

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  breadcrumb: string;
  icon: typeof MessageSquare;
}> = [
  { id: 'companion', label: 'Workspace', breadcrumb: 'Workspace / Companion · Operator · Research', icon: MessageSquare },
  { id: 'parity', label: 'Parity Matrix', breadcrumb: 'Scope / Four-Reference Parity Matrix', icon: Layers },
  { id: 'gate0', label: 'Gate 0 & Docs', breadcrumb: 'Governance / Gate 0 & Docs', icon: ClipboardCheck },
  { id: 'roadmap', label: 'Roadmap', breadcrumb: 'Planning / Roadmap', icon: Compass },
  { id: 'governance', label: 'Privacy & Controls', breadcrumb: 'Security / Privacy & Controls', icon: Shield },
];

function formatClockTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('companion');
  const [activeMode, setActiveMode] = useState<SarathiMode>('companion');
  const [persona, setPersona] = useState<CompanionPersona>('calm');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [docs, setDocs] = useState<RepoDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isListeningOrb, setIsListeningOrb] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; code?: string } | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatRequestIdRef = useRef(0);

  // Ephemeral session bearer token kept strictly in JS memory (never localStorage)
  const sessionTokenRef = useRef<string | null>(null);

  const [permissions, setPermissions] = useState<PermissionScope[]>(DEFAULT_PERMISSION_SCOPES);
  const [memoryNotes, setMemoryNotes] = useState<MemoryNote[]>([]);
  const [memoryPaused, setMemoryPaused] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [checkedStartIds, setCheckedStartIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKED_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage availability errors
    }
  }, [theme]);

  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const syncPermissionsFromServer = useCallback((serverMap: Record<string, boolean>) => {
    setPermissions((prev) =>
      prev.map((perm) =>
        perm.id in serverMap ? { ...perm, granted: Boolean(serverMap[perm.id]) } : perm,
      ),
    );
  }, []);

  const ensureSession = useCallback(async (): Promise<string> => {
    if (sessionTokenRef.current) return sessionTokenRef.current;
    const res = await fetch('/api/session', { method: 'POST' });
    if (!res.ok) {
      throw new Error('Unable to initialize server policy session.');
    }
    const data = (await res.json()) as {
      token: string;
      permissions: Record<string, boolean>;
    };
    sessionTokenRef.current = data.token;
    if (data.permissions) {
      syncPermissionsFromServer(data.permissions);
    }
    return data.token;
  }, [syncPermissionsFromServer]);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [healthRes, docsRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/docs'),
          ensureSession().catch(() => null),
        ]);
        if (active && healthRes.ok) {
          const healthData = (await healthRes.json()) as HealthStatus;
          setHealth(healthData);
        }
        if (active && docsRes.ok) {
          const docsData = (await docsRes.json()) as { docs: RepoDoc[] };
          setDocs(Array.isArray(docsData.docs) ? docsData.docs : []);
        }
      } catch {
        // Handled cleanly in individual view states
      } finally {
        if (active) setDocsLoading(false);
      }
    }
    void loadInitialData();
    return () => {
      active = false;
    };
  }, [ensureSession]);

  function appendAudit(action: string, outcome: AuditEntry['outcome'], detail: string) {
    setAuditEntries((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        timestamp: formatClockTime(),
        outcome,
        detail,
      },
      ...prev,
    ]);
  }

  async function dispatchChat(
    conversation: ChatMessage[],
    researchSource?: { label: string; text: string },
  ) {
    const requestId = ++chatRequestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorState(null);

    try {
      const token = await ensureSession().catch(() => null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          messages: conversation.map((m) => ({ role: m.role, text: m.text })),
          mode: activeMode,
          persona,
          memoryPaused,
          memoryNotes: memoryNotes.map((n) => ({ label: n.label, pinned: n.pinned })),
          untrustedSourceLabel:
            activeMode === 'research' && researchSource?.text.trim()
              ? researchSource.label.trim() || 'Untrusted Excerpt'
              : undefined,
          untrustedSourceText:
            activeMode === 'research' && researchSource?.text.trim()
              ? researchSource.text
              : undefined,
          workspaceContext: {
            activeView,
          },
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        structured?: StructuredAssistantPayload;
        model?: string;
        error?: string;
        code?: string;
      };

      if (requestId !== chatRequestIdRef.current) return;

      if (!response.ok || !payload.reply) {
        setErrorState({
          message: payload.error || 'The cloud AI request could not be completed.',
          code: payload.code,
        });
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        text: payload.reply,
        timestamp: formatClockTime(),
        model: payload.model,
        mode: activeMode,
        structured: payload.structured,
      };
      setMessages([...conversation, assistantMsg]);
    } catch (err) {
      if (requestId !== chatRequestIdRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorState({ message: 'Request cancelled by user.', code: 'CANCELLED' });
        return;
      }
      setErrorState({
        message: 'Network error while contacting the Sārathi backend.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      if (requestId === chatRequestIdRef.current) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  }

  async function handleSendMessage(
    text: string,
    researchSource?: { label: string; text: string },
  ) {
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatClockTime(),
      mode: activeMode,
    };
    const nextConversation = [...messages, userMsg];
    setMessages(nextConversation);
    await dispatchChat(nextConversation, researchSource);
  }

  async function handleRetryLast() {
    if (messages.length === 0 || isLoading) return;
    const last = messages[messages.length - 1];
    if (last.role === 'user') {
      await dispatchChat(messages);
    }
  }

  function handleCancelRequest() {
    abortControllerRef.current?.abort();
  }

  function handleClearSession() {
    chatRequestIdRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setMessages([]);
    setErrorState(null);
    setIsLoading(false);
    appendAudit('Clear Ephemeral Session', 'Confirmed', 'Cleared in-browser conversation history');
  }

  async function handleProposeAction(input: {
    actionType: ActionProposalClient['actionType'];
    target: string;
    summary: string;
    parameters: Record<string, string | number | boolean>;
  }): Promise<ActionProposalClient> {
    let token = await ensureSession();
    let res = await fetch('/api/policy/propose', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });

    if (res.status === 401) {
      sessionTokenRef.current = null;
      token = await ensureSession();
      res = await fetch('/api/policy/propose', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      });
    }

    const data = (await res.json()) as {
      proposal?: ActionProposalClient;
      error?: string;
      code?: string;
    };

    if (!res.ok || !data.proposal) {
      appendAudit(
        `Policy Proposal: ${input.actionType}`,
        'Blocked',
        data.error || 'Server policy rejected action proposal.',
      );
      throw new Error(data.error || 'Server policy rejected action proposal.');
    }

    return data.proposal;
  }

  async function handleResolveProposal(
    proposal: ActionProposalClient,
    decision: 'approve' | 'cancel',
  ): Promise<ActionProposalClient> {
    const token = await ensureSession();
    const res = await fetch('/api/policy/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        proposalId: proposal.proposalId,
        parameterDigest: proposal.parameterDigest,
        decision,
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      status?: ActionProposalClient['status'];
      error?: string;
      auditNote?: string;
    };

    if (!res.ok || !data.ok) {
      appendAudit(
        `Policy Confirm: ${proposal.actionType}`,
        'Blocked',
        data.error || 'Server rejected confirmation.',
      );
      throw new Error(data.error || 'Server rejected action confirmation.');
    }

    const updated: ActionProposalClient = {
      ...proposal,
      status: data.status || (decision === 'approve' ? 'confirmed' : 'cancelled'),
    };

    appendAudit(
      proposal.summary,
      decision === 'approve' ? 'Confirmed' : 'Cancelled',
      `${data.auditNote || 'Resolved'} (digest ${proposal.parameterDigest.slice(0, 10)}...)`,
    );

    return updated;
  }

  async function handleConfirmExportSession(proposal: ActionProposalClient) {
    await handleResolveProposal(proposal, 'approve');

    const markdown = [
      '# PROJECT SĀRATHI — Session Brief',
      `Exported: ${new Date().toISOString()}`,
      `Retention Boundary: Ephemeral in-session (M2 Web Prototype)`,
      `Policy Digest: ${proposal.parameterDigest}`,
      '',
      ...messages.map(
        (m) => `### ${m.role === 'user' ? 'User' : `Sārathi (${m.mode || 'companion'})`} (${m.timestamp})\n\n${m.text}\n`,
      ),
    ].join('\n');

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `sarathi-session-${Date.now()}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function handleTogglePermission(id: string) {
    const target = permissions.find((p) => p.id === id);
    if (!target) return;
    const nextGranted = !target.granted;

    try {
      let token = await ensureSession();
      let res = await fetch('/api/policy/permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ permissionId: id, granted: nextGranted }),
      });

      if (res.status === 401) {
        sessionTokenRef.current = null;
        token = await ensureSession();
        res = await fetch('/api/policy/permissions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ permissionId: id, granted: nextGranted }),
        });
      }

      const data = (await res.json()) as {
        permissions?: Record<string, boolean>;
        error?: string;
      };

      if (!res.ok || !data.permissions) {
        appendAudit(
          `Permission: ${target.label}`,
          'Blocked',
          data.error || 'Server policy blocked permission change.',
        );
        return;
      }

      syncPermissionsFromServer(data.permissions);
      appendAudit(
        `Permission: ${target.label}`,
        nextGranted ? 'Granted' : 'Revoked',
        `Server policy updated (${nextGranted ? 'enabled' : 'revoked'})`,
      );
    } catch {
      appendAudit(
        `Permission: ${target.label}`,
        'Blocked',
        'Failed to reach server policy endpoint.',
      );
    }
  }

  function handleToggleStartId(id: string) {
    setCheckedStartIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(CHECKED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }

  function handleToggleMemoryPaused() {
    setMemoryPaused((prev) => {
      const next = !prev;
      appendAudit(
        'Session Memory State',
        next ? 'Revoked' : 'Granted',
        next ? 'Paused session memory learning' : 'Resumed session memory context',
      );
      return next;
    });
  }

  function handleAddMemoryNote(label: string) {
    const note: MemoryNote = {
      id: `mem-${Date.now()}`,
      label,
      pinned: false,
      updatedAt: formatClockTime(),
    };
    setMemoryNotes((prev) => [note, ...prev]);
    appendAudit('Session Memory Added', 'Confirmed', `Added ephemeral note: ${label}`);
  }

  function handleEditMemoryNote(id: string, newLabel: string) {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    setMemoryNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, label: trimmed, updatedAt: formatClockTime() } : n)),
    );
    appendAudit('Session Memory Edited', 'Confirmed', `Updated ephemeral note: ${trimmed}`);
  }

  function handleTogglePinMemoryNote(id: string) {
    setMemoryNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: formatClockTime() } : n)),
    );
  }

  function handleDeleteMemoryNote(id: string) {
    setMemoryNotes((prev) => prev.filter((n) => n.id !== id));
    appendAudit('Session Memory Deleted', 'Confirmed', 'Removed user memory note from session');
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const orbState: OrbState = errorState
    ? 'error'
    : isLoading
      ? 'thinking'
      : isListeningOrb
        ? 'listening'
        : 'idle';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white dark:bg-[#0B1120] border-r border-slate-200 dark:border-slate-800/80">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800/80">
          <SarathiEmblem className="w-6 h-6 shrink-0" state={orbState} />
          <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            PROJECT SĀRATHI
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-500/15 dark:text-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-indigo-800 dark:text-cyan-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex-1 inline-flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Command className="w-3.5 h-3.5 text-slate-500 dark:text-cyan-400" />
                <span>Commands</span>
              </span>
              <kbd className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-700" />
              )}
            </button>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 px-1">
            <div className="font-medium text-slate-700 dark:text-slate-300">
              Your Intelligence. Your World.
            </div>
            <div>M2 Web Prototype · Cloud AI Only</div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 bg-white dark:bg-[#0B1120] h-full border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <SarathiEmblem className="w-6 h-6 shrink-0" state={orbState} />
                <span className="font-display font-semibold text-base text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
                  PROJECT SĀRATHI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-500/15 dark:text-indigo-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPaletteOpen(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
              >
                <Command className="w-3.5 h-3.5" />
                <span>Commands</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label="Toggle theme"
                className="p-2 text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
              {currentNav.breadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleClearSession();
                setActiveView('companion');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Session</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {activeView === 'companion' && (
            <CompanionView
              messages={messages}
              activeMode={activeMode}
              onChangeMode={setActiveMode}
              persona={persona}
              onChangePersona={setPersona}
              memoryNotes={memoryNotes}
              memoryPaused={memoryPaused}
              onToggleMemoryPaused={handleToggleMemoryPaused}
              onAddMemoryNote={handleAddMemoryNote}
              onEditMemoryNote={handleEditMemoryNote}
              onTogglePinMemoryNote={handleTogglePinMemoryNote}
              onDeleteMemoryNote={handleDeleteMemoryNote}
              onSendMessage={handleSendMessage}
              onRetryLast={handleRetryLast}
              onCancelRequest={handleCancelRequest}
              onRequestClearSession={handleClearSession}
              onProposeAction={handleProposeAction}
              onResolveProposal={handleResolveProposal}
              onConfirmExportSession={handleConfirmExportSession}
              onListeningChange={setIsListeningOrb}
              orbState={orbState}
              isLoading={isLoading}
              errorState={errorState}
              health={health}
              permissions={permissions}
            />
          )}

          {activeView === 'parity' && <ParityMatrixView />}

          {activeView === 'gate0' && (
            <GateAuditView
              docs={docs}
              docsLoading={docsLoading}
              checkedStartIds={checkedStartIds}
              onToggleStartId={handleToggleStartId}
            />
          )}

          {activeView === 'roadmap' && <RoadmapView />}

          {activeView === 'governance' && (
            <GovernanceView
              permissions={permissions}
              onTogglePermission={handleTogglePermission}
              auditEntries={auditEntries}
            />
          )}
        </main>
      </div>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveView}
        onSwitchMode={setActiveMode}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNewSession={() => {
          handleClearSession();
          setActiveView('companion');
        }}
      />
    </div>
  );
}

export default App;

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Command,
  Compass,
  Layers,
  LayoutGrid,
  Maximize2,
  Menu,
  MessageSquare,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  Plus,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { AccentThemeSelector, VALID_ACCENT_THEMES } from './components/AccentThemeSelector';
import { CommandPalette } from './components/CommandPalette';
import { CompanionView } from './components/CompanionView';
import { SarathiEmblem } from './components/SarathiEmblem';
import { DEFAULT_PERMISSION_SCOPES } from './data/projectBaseline';

const CapabilityCoverageView = lazy(() =>
  import('./components/CapabilityCoverageView').then((m) => ({
    default: m.CapabilityCoverageView,
  })),
);
const GateAuditView = lazy(() =>
  import('./components/GateAuditView').then((m) => ({
    default: m.GateAuditView,
  })),
);
const GovernanceView = lazy(() =>
  import('./components/GovernanceView').then((m) => ({
    default: m.GovernanceView,
  })),
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({
    default: m.RoadmapView,
  })),
);
const GoogleWorkspaceView = lazy(() =>
  import('./components/GoogleWorkspaceView').then((m) => ({
    default: m.GoogleWorkspaceView,
  })),
);
import type {
  AccentTheme,
  ActionProposalClient,
  AuditEntry,
  ChatMessage,
  CompanionPersona,
  HealthStatus,
  MemoryCategory,
  MemoryNote,
  OperatorStepRunState,
  OrbState,
  PermissionScope,
  RepoDoc,
  SarathiMode,
  SpeechLang,
  StructuredAssistantPayload,
  WorkspaceView,
} from './types/sarathi';

const CHECKED_STORAGE_KEY = 'sarathi_gate0_local_review_v1';
const THEME_STORAGE_KEY = 'sarathi_theme_v1';
const ACCENT_THEME_STORAGE_KEY = 'sarathi_accent_theme_v1';

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  breadcrumb: string;
  icon: typeof MessageSquare;
}> = [
  {
    id: 'companion',
    label: 'Workspace',
    breadcrumb: 'Workspace / Companion · Operator · Research',
    icon: MessageSquare,
  },
  {
    id: 'capabilities',
    label: 'Capabilities',
    breadcrumb: 'Scope / SĀRATHI Capability Coverage (SAR-CAP-001)',
    icon: Layers,
  },
  { id: 'gate0', label: 'Gate 0 & Docs', breadcrumb: 'Governance / Gate 0 & Docs', icon: ClipboardCheck },
  { id: 'roadmap', label: 'Roadmap', breadcrumb: 'Planning / Roadmap', icon: Compass },
  { id: 'governance', label: 'Privacy & Controls', breadcrumb: 'Security / Privacy & Controls', icon: Shield },
  {
    id: 'integrations',
    label: 'Google Apps',
    breadcrumb: 'Integrations / Drive · Sheets · Gmail · Calendar · Tasks · Meet · Contacts',
    icon: LayoutGrid,
  },
];

function formatClockTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getModeBoundaryLabel(mode: SarathiMode): string {
  switch (mode) {
    case 'operator':
      return 'Planner only: decomposes goals and issues Policy Plane previews. Live device and browser execution remains blocked.';
    case 'research':
      return 'Evidence synthesis: isolates external excerpts inside untrusted delimiters and separates claims from gaps.';
    case 'companion':
    default:
      return 'Conversational continuity: warm, transparent AI assistance. Rapport never grants action authority.';
  }
}

export function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('companion');
  const [activeMode, setActiveMode] = useState<SarathiMode>('companion');
  const [persona, setPersona] = useState<CompanionPersona>('calm');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [focusView, setFocusView] = useState(false);
  const [contextPanelOpen, setContextPanelOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return stored === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => {
    try {
      const stored = localStorage.getItem(ACCENT_THEME_STORAGE_KEY);
      return stored && VALID_ACCENT_THEMES.has(stored) ? (stored as AccentTheme) : 'indigo';
    } catch {
      return 'indigo';
    }
  });

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [docs, setDocs] = useState<RepoDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreamingReply, setIsStreamingReply] = useState(false);
  const [isListeningOrb, setIsListeningOrb] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; code?: string } | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatRequestIdRef = useRef(0);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const contextRailBtnRef = useRef<HTMLButtonElement | null>(null);

  // Ephemeral session bearer token kept strictly in JS memory (never localStorage)
  const sessionTokenRef = useRef<string | null>(null);
  const seenServerAuditIdsRef = useRef<Set<string>>(new Set());

  const [permissions, setPermissions] = useState<PermissionScope[]>(DEFAULT_PERMISSION_SCOPES);
  const [memoryNotes, setMemoryNotes] = useState<MemoryNote[]>([]);
  const [memoryPaused, setMemoryPaused] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [composerDraft, setComposerDraft] = useState('');
  const [untrustedLabel, setUntrustedLabel] = useState('Synthetic Excerpt');
  const [untrustedText, setUntrustedText] = useState('');
  const [fileLoadNotice, setFileLoadNotice] = useState<string | null>(null);
  const [operatorProposals, setOperatorProposals] = useState<
    Record<string, ActionProposalClient>
  >({});
  const [stepRunStates, setStepRunStates] = useState<
    Record<string, Record<number, OperatorStepRunState>>
  >({});
  const [abortedMsgPlans, setAbortedMsgPlans] = useState<Record<string, boolean>>({});
  const [speechLang, setSpeechLang] = useState<SpeechLang>(() =>
    typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('hi')
      ? 'hi-IN'
      : 'en-IN',
  );
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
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
    if (accentTheme === 'indigo') {
      document.documentElement.removeAttribute('data-accent');
    } else {
      document.documentElement.setAttribute('data-accent', accentTheme);
    }
    try {
      localStorage.setItem(ACCENT_THEME_STORAGE_KEY, accentTheme);
    } catch {
      // Ignore storage availability errors
    }
  }, [accentTheme]);

  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const lower = e.key.toLowerCase();
      if (lower === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key >= '1' && e.key <= '6') {
        const target = NAV_ITEMS[Number(e.key) - 1];
        if (target) {
          e.preventDefault();
          setActiveView(target.id);
          setMobileMenuOpen(false);
        }
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    function handleDrawerEscape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || paletteOpen) return;
      if (mobileMenuOpen) {
        e.preventDefault();
        setMobileMenuOpen(false);
        mobileMenuBtnRef.current?.focus();
        return;
      }
      if (contextPanelOpen && typeof window !== 'undefined' && window.innerWidth < 768) {
        e.preventDefault();
        setContextPanelOpen(false);
        contextRailBtnRef.current?.focus();
        return;
      }
      if (focusView) {
        e.preventDefault();
        setFocusView(false);
      }
    }
    window.addEventListener('keydown', handleDrawerEscape);
    return () => window.removeEventListener('keydown', handleDrawerEscape);
  }, [mobileMenuOpen, contextPanelOpen, paletteOpen, focusView]);

  const syncPermissionsFromServer = useCallback((serverMap: Record<string, boolean>) => {
    setPermissions((prev) =>
      prev.map((perm) =>
        perm.id in serverMap ? { ...perm, granted: Boolean(serverMap[perm.id]) } : perm,
      ),
    );
  }, []);

  const syncServerAudit = useCallback(async (tokenOverride?: string | null) => {
    const token = tokenOverride ?? sessionTokenRef.current;
    if (!token) return;
    try {
      const res = await fetch('/api/policy/audit', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { entries?: AuditEntry[] };
      if (!Array.isArray(data.entries)) return;
      const unseen = data.entries.filter((entry) => !seenServerAuditIdsRef.current.has(entry.id));
      if (unseen.length === 0) return;
      for (const entry of unseen) {
        seenServerAuditIdsRef.current.add(entry.id);
      }
      setAuditEntries((prev) => [...unseen, ...prev]);
    } catch {
      // Ignore non-blocking audit poll errors
    }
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
    seenServerAuditIdsRef.current.clear();
    if (data.permissions) {
      syncPermissionsFromServer(data.permissions);
    }
    void syncServerAudit(data.token);
    return data.token;
  }, [syncPermissionsFromServer, syncServerAudit]);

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

  function appendAudit(
    action: string,
    outcome: AuditEntry['outcome'],
    detail: string,
    source: AuditEntry['source'] = 'client',
  ) {
    setAuditEntries((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        timestamp: formatClockTime(),
        outcome,
        detail,
        source,
      },
      ...prev,
    ]);
  }

  async function dispatchChat(
    conversation: ChatMessage[],
    researchSource?: { label: string; text: string },
    modeOverride?: SarathiMode,
  ) {
    const targetMode = modeOverride ?? activeMode;
    const requestId = ++chatRequestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setIsStreamingReply(false);
    setErrorState(null);

    let receivedAnyChunk = false;

    try {
      const token = await ensureSession().catch(() => null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const requestBody = JSON.stringify({
        messages: conversation.map((m) => ({ role: m.role, text: m.text })),
        mode: targetMode,
        persona,
        memoryPaused,
        memoryNotes: memoryNotes.map((n) => ({ label: n.label, pinned: n.pinned })),
        untrustedSourceLabel:
          targetMode === 'research' && researchSource?.text.trim()
            ? researchSource.label.trim() || 'Untrusted Excerpt'
            : undefined,
        untrustedSourceText:
          targetMode === 'research' && researchSource?.text.trim()
            ? researchSource.text
            : undefined,
        workspaceContext: {
          activeView,
        },
      });

      if (targetMode === 'companion') {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: requestBody,
        });

        if (requestId !== chatRequestIdRef.current) return;

        if (!response.ok || !response.body) {
          let errPayload: { error?: string; code?: string } = {};
          try {
            errPayload = (await response.json()) as { error?: string; code?: string };
          } catch {
            // Ignore non-JSON error body
          }
          setErrorState({
            message: errPayload.error || 'The cloud AI stream could not be started.',
            code: errPayload.code,
          });
          return;
        }

        const streamingMsgId = `ast-${Date.now()}`;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';
        let streamModel = health?.model;
        let streamErrored = false;

        const processEventBlock = (block: string) => {
          const lines = block.split('\n');
          let eventType = 'message';
          const dataLines: string[] = [];
          for (const rawLine of lines) {
            const line = rawLine.trimEnd();
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;

          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
          } catch {
            return;
          }

          if (eventType === 'chunk' && typeof parsed.delta === 'string') {
            receivedAnyChunk = true;
            setIsStreamingReply(true);
            accumulatedText += parsed.delta;
            const currentSnapshot = accumulatedText;
            setMessages((prev) => {
              const idx = prev.findIndex((m) => m.id === streamingMsgId);
              if (idx === -1) {
                return [
                  ...prev,
                  {
                    id: streamingMsgId,
                    role: 'assistant',
                    text: currentSnapshot,
                    timestamp: formatClockTime(),
                    model: streamModel,
                    mode: targetMode,
                  },
                ];
              }
              const next = [...prev];
              next[idx] = { ...next[idx], text: currentSnapshot };
              return next;
            });
          } else if (eventType === 'done') {
            if (typeof parsed.model === 'string') streamModel = parsed.model;
            const finalText =
              typeof parsed.reply === 'string' && parsed.reply.trim()
                ? parsed.reply.trim()
                : accumulatedText;
            if (finalText) {
              setMessages((prev) => {
                const idx = prev.findIndex((m) => m.id === streamingMsgId);
                if (idx === -1) {
                  return [
                    ...prev,
                    {
                      id: streamingMsgId,
                      role: 'assistant',
                      text: finalText,
                      timestamp: formatClockTime(),
                      model: streamModel,
                      mode: targetMode,
                    },
                  ];
                }
                const next = [...prev];
                next[idx] = { ...next[idx], text: finalText, model: streamModel };
                return next;
              });
            }
          } else if (eventType === 'error') {
            streamErrored = true;
            setErrorState({
              message:
                typeof parsed.error === 'string'
                  ? parsed.error
                  : 'The cloud AI stream encountered an error.',
              code: typeof parsed.code === 'string' ? parsed.code : undefined,
            });
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (requestId !== chatRequestIdRef.current) return;
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';
          for (const block of blocks) {
            if (block.trim()) processEventBlock(block);
          }
        }
        if (buffer.trim()) {
          processEventBlock(buffer);
        }

        if (!receivedAnyChunk && !streamErrored) {
          setErrorState({
            message: 'The cloud AI provider closed the stream without returning content.',
            code: 'EMPTY_PROVIDER_RESPONSE',
          });
        } else if (!streamErrored) {
          void syncServerAudit(token);
        }
        return;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: requestBody,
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
        mode: targetMode,
        structured: payload.structured,
      };
      setMessages([...conversation, assistantMsg]);
      void syncServerAudit(token);
    } catch (err) {
      if (requestId !== chatRequestIdRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorState({
          message: receivedAnyChunk ? 'Streaming stopped by user.' : 'Request cancelled by user.',
          code: 'CANCELLED',
        });
        return;
      }
      setErrorState({
        message: 'Network error while contacting the Sārathi backend.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      if (requestId === chatRequestIdRef.current) {
        setIsLoading(false);
        setIsStreamingReply(false);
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
      return;
    }
    await handleRegenerateLast();
  }

  async function handleRegenerateLast() {
    if (messages.length === 0 || isLoading) return;
    const last = messages[messages.length - 1];
    if (last.role !== 'assistant') return;
    const baseConversation = messages.slice(0, -1);
    if (baseConversation.length === 0) return;
    setMessages(baseConversation);
    await dispatchChat(baseConversation, undefined, last.mode ?? activeMode);
  }

  async function handleEditUserMessage(id: string, newText: string) {
    const trimmed = newText.trim();
    if (!trimmed || isLoading) return;
    const idx = messages.findIndex((m) => m.id === id && m.role === 'user');
    if (idx === -1) return;
    const targetMode = messages[idx].mode ?? activeMode;
    const updatedUserMsg: ChatMessage = {
      ...messages[idx],
      text: trimmed,
      timestamp: formatClockTime(),
    };
    const truncated = [...messages.slice(0, idx), updatedUserMsg];
    setMessages(truncated);
    await dispatchChat(truncated, undefined, targetMode);
  }

  function handleCancelRequest() {
    abortControllerRef.current?.abort();
  }

  function handleClearSession() {
    chatRequestIdRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setMessages([]);
    setComposerDraft('');
    setUntrustedLabel('Synthetic Excerpt');
    setUntrustedText('');
    setFileLoadNotice(null);
    setOperatorProposals({});
    setStepRunStates({});
    setAbortedMsgPlans({});
    setErrorState(null);
    setIsLoading(false);
    setIsStreamingReply(false);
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
      void syncServerAudit(token);
      if (res.status !== 403) {
        appendAudit(
          `Policy Proposal: ${input.actionType}`,
          'Blocked',
          data.error || 'Server policy rejected action proposal.',
        );
      }
      throw new Error(data.error || 'Server policy rejected action proposal.');
    }

    void syncServerAudit(token);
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
      void syncServerAudit(token);
      throw new Error(data.error || 'Server rejected action confirmation.');
    }

    const updated: ActionProposalClient = {
      ...proposal,
      status: data.status || (decision === 'approve' ? 'confirmed' : 'cancelled'),
    };

    void syncServerAudit(token);
    return updated;
  }

  async function handleRecordOperatorSimEvent(
    eventType: 'step-approved-sim' | 'step-skipped-sim' | 'emergency-stop',
    meta: { stepIndex?: number; stepCount?: number },
  ) {
    try {
      const token = await ensureSession();
      const res = await fetch('/api/policy/operator-sim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ eventType, ...meta }),
      });
      if (res.ok) {
        void syncServerAudit(token);
      }
    } catch {
      // Non-blocking audit sync fallback
    }
  }

  async function handleConfirmExportSession(
    proposal: ActionProposalClient,
    exportMessagesSnapshot?: ChatMessage[],
  ) {
    await handleResolveProposal(proposal, 'approve');
    const token = await ensureSession();
    const sourceMessages = exportMessagesSnapshot ?? messages;
    const exportRes = await fetch('/api/policy/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        proposalId: proposal.proposalId,
        parameterDigest: proposal.parameterDigest,
        messages: sourceMessages.map((m) => ({
          role: m.role,
          text: m.text,
          mode: m.mode,
          timestamp: m.timestamp,
        })),
      }),
    });

    const exportData = (await exportRes.json()) as {
      ok?: boolean;
      filename?: string;
      markdown?: string;
      error?: string;
    };

    void syncServerAudit(token);

    if (!exportRes.ok || !exportData.ok || !exportData.markdown) {
      throw new Error(exportData.error || 'Server rejected verified export payload.');
    }

    const blob = new Blob([exportData.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = exportData.filename || `sarathi-session-${Date.now()}.md`;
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

      void syncServerAudit(token);

      if (!res.ok || !data.permissions) {
        return;
      }

      syncPermissionsFromServer(data.permissions);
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

  function handleAddMemoryNote(label: string, category: MemoryCategory = 'Context') {
    const note: MemoryNote = {
      id: `mem-${Date.now()}`,
      label,
      category,
      source: 'User Note',
      pinned: false,
      updatedAt: formatClockTime(),
    };
    setMemoryNotes((prev) => [note, ...prev]);
    appendAudit('Session Memory Added', 'Confirmed', `[${category}] Added ephemeral note: ${label}`);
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

  function handleClearAllMemory() {
    const count = memoryNotes.length;
    setMemoryNotes([]);
    appendAudit(
      'Session Memory Cleared',
      'Confirmed',
      `Cleared all ${count} ephemeral memory note(s) from browser session`,
    );
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const orbState: OrbState = errorState
    ? 'error'
    : isStreamingReply
      ? 'responding'
      : isLoading
        ? 'thinking'
        : isListeningOrb
          ? 'listening'
          : 'idle';

  const pinnedMemories = memoryNotes.filter((n) => n.pinned);
  const voicePermGranted =
    permissions.find((p) => p.id === 'voice-microphone')?.granted ?? false;

  const providerSummaryShort =
    health === null
      ? 'Checking provider'
      : health.aiConfigured
        ? 'Provider ready'
        : 'Provider unconfigured';

  const contextRailBody = (
    <>
      <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] pb-3.5">
        <div className="min-w-0 space-y-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-[#9AAEC5]">
            Intelligence Inspector
          </h2>
          <p className="text-[11.5px] font-medium text-slate-700 dark:text-[#F2F6FC] leading-snug">
            Prototype · Ephemeral session ·{' '}
            <span
              className={
                health === null
                  ? 'text-slate-500 dark:text-[#9AAEC5]'
                  : health.aiConfigured
                    ? 'text-emerald-700 dark:text-[#35D49A]'
                    : 'text-amber-700 dark:text-[#F7BC65]'
              }
            >
              {providerSummaryShort}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setContextPanelOpen(false);
            contextRailBtnRef.current?.focus();
          }}
          aria-label="Close contextual rail"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-[#F2F6FC] hover:bg-slate-100 dark:hover:bg-[#152236] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <details open className="group text-xs">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#F2F6FC] cursor-pointer select-none py-0.5">
          <span>Session &amp; Core State</span>
          <span className="font-mono text-[10px] text-[var(--sarathi-mode-accent)] capitalize">
            {activeMode}
          </span>
        </summary>
        <dl className="mt-2.5 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-[#9AAEC5]">Active Mode</dt>
            <dd className="font-medium capitalize text-[var(--sarathi-mode-accent)]">
              {activeMode}
            </dd>
          </div>
          {activeMode === 'companion' && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-[#9AAEC5]">Response Tone</dt>
              <dd className="font-medium capitalize text-slate-800 dark:text-[#F2F6FC]">
                {persona}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-[#9AAEC5]">Core State</dt>
            <dd className="font-mono text-slate-700 dark:text-[#DCE6F3]">{orbState}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-[#9AAEC5]">Session Lifetime</dt>
            <dd className="text-slate-700 dark:text-[#DCE6F3]">Ephemeral RAM</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-[#9AAEC5]">Provider</dt>
            <dd
              className={`font-medium ${
                health === null
                  ? 'text-slate-500 dark:text-[#9AAEC5]'
                  : health.aiConfigured
                    ? 'text-emerald-700 dark:text-[#35D49A]'
                    : 'text-amber-700 dark:text-[#F7BC65]'
              }`}
            >
              {health === null
                ? 'Checking...'
                : health.aiConfigured
                  ? health.model || 'Cloud AI ready'
                  : 'Secret not configured'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-500 dark:text-[#9AAEC5]">Microphone Policy</dt>
            <dd
              className={`font-medium ${
                voicePermGranted
                  ? 'text-emerald-700 dark:text-[#35D49A]'
                  : 'text-amber-700 dark:text-[#F7BC65]'
              }`}
            >
              {voicePermGranted ? 'Allowed' : 'Revoked'}
            </dd>
          </div>
        </dl>
      </details>

      <details open className="group text-xs pt-3.5 border-t border-slate-200/80 dark:border-[rgba(142,185,221,0.14)]">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#F2F6FC] cursor-pointer select-none py-0.5">
          <span>Server Permissions</span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
            {permissions.filter((p) => p.granted).length}/{permissions.length}
          </span>
        </summary>
        <div className="mt-2.5 space-y-2.5">
          <ul className="space-y-1.5 text-[11px]">
            {permissions.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span className="text-slate-600 dark:text-[#9AAEC5] truncate">{p.label}</span>
                <span
                  className={`font-medium shrink-0 ${
                    p.id === 'workspace-actions'
                      ? 'text-rose-700 dark:text-[#FC7185]'
                      : p.granted
                        ? 'text-emerald-700 dark:text-[#35D49A]'
                        : 'text-slate-500 dark:text-[#9AAEC5]'
                  }`}
                >
                  {p.id === 'workspace-actions'
                    ? 'Blocked'
                    : p.granted
                      ? 'Granted'
                      : 'Revoked'}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setActiveView('governance');
              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                setContextPanelOpen(false);
              }
            }}
            className="text-[11px] font-medium text-[var(--sarathi-mode-accent)] hover:underline cursor-pointer"
          >
            Manage in Privacy &amp; Controls →
          </button>
        </div>
      </details>

      <details open className="group text-xs pt-3.5 border-t border-slate-200/80 dark:border-[rgba(142,185,221,0.14)]">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#F2F6FC] cursor-pointer select-none py-0.5">
          <span>Session Memory</span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
            {memoryPaused ? 'Paused' : `${pinnedMemories.length}/${memoryNotes.length}`}
          </span>
        </summary>
        <div className="mt-2 space-y-2">
          <p className="text-[11px] text-slate-500 dark:text-[#9AAEC5] leading-relaxed">
            Ephemeral notes kept in browser memory only. Cleared on refresh or new session.
          </p>
          {memoryNotes.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-[#9AAEC5]">
              No session notes added yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {(pinnedMemories.length > 0 ? pinnedMemories : memoryNotes.slice(0, 3)).map(
                (note) => (
                  <li
                    key={note.id}
                    className={`p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#0A111D]/80 border border-slate-200/80 dark:border-[rgba(142,185,221,0.14)] ${
                      memoryPaused ? 'opacity-60 line-through' : ''
                    }`}
                  >
                    <div className="text-[10px] font-mono text-[var(--sarathi-mode-accent)]">
                      {note.category}
                    </div>
                    <div className="text-slate-800 dark:text-[#F2F6FC] mt-0.5">{note.label}</div>
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      </details>

      <details open className="group text-xs pt-3.5 border-t border-slate-200/80 dark:border-[rgba(190,220,255,0.15)]">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#EDF4FF] cursor-pointer select-none py-0.5">
          <span>Capability Status</span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#A5B7CD] group-open:hidden">
            Expand
          </span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#A5B7CD] hidden group-open:inline">
            Hide
          </span>
        </summary>
        <ul className="mt-2.5 space-y-2 text-[11px]">
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Chat &amp; Streaming</span>
            <span className="font-medium text-emerald-700 dark:text-[#35D49A] shrink-0">
              {health?.aiConfigured ? 'Active' : 'Unavailable'}
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Policy &amp; Digest Gates</span>
            <span className="font-medium text-emerald-700 dark:text-[#35D49A] shrink-0">
              Active
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Voice Input / TTS</span>
            <span className="font-medium text-emerald-700 dark:text-[#35D49A] shrink-0">
              {voicePermGranted ? 'Active (gated)' : 'Unavailable'}
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Operator Plan Preview</span>
            <span className="font-medium text-sky-700 dark:text-[#7DD3FC] shrink-0">
              Experimental
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Research Excerpt Audit</span>
            <span className="font-medium text-sky-700 dark:text-[#7DD3FC] shrink-0">
              Experimental
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">OS &amp; Workspace Actions</span>
            <span className="font-medium text-rose-700 dark:text-[#FC7185] shrink-0">
              Unavailable
            </span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <span className="text-slate-700 dark:text-[#EDF4FF]">Persistent Memory (M6+)</span>
            <span className="font-medium text-slate-500 dark:text-[#A5B7CD] shrink-0">
              Planned
            </span>
          </li>
        </ul>
      </details>

      <details className="group text-xs pt-3.5 border-t border-slate-200/80 dark:border-[rgba(190,220,255,0.15)]">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#EDF4FF] cursor-pointer select-none py-0.5">
          <span>Security &amp; Prototype Bounds</span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#A5B7CD] group-open:hidden">
            Expand
          </span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#A5B7CD] hidden group-open:inline">
            Hide
          </span>
        </summary>
        <div className="mt-2.5 space-y-2.5 text-[11px] text-slate-600 dark:text-[#A5B7CD] leading-relaxed">
          <p>{getModeBoundaryLabel(activeMode)}</p>
          <div className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-[#09101C]/80 border border-slate-200/80 dark:border-[rgba(190,220,255,0.15)] space-y-1">
            <div className="font-semibold text-slate-800 dark:text-[#EDF4FF]">
              Synthetic Test Data Only
            </div>
            <p>
              M0–M5 web prototype. Avoid personal, confidential, or production credentials in
              prompts. External device and workspace execution remains blocked.
            </p>
          </div>
        </div>
      </details>

      <details className="group text-xs pt-3.5 border-t border-slate-200/80 dark:border-[rgba(142,185,221,0.14)]">
        <summary className="list-none flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-[#F2F6FC] cursor-pointer select-none py-0.5">
          <span>Recent Policy Audit</span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
            {auditEntries.length}
          </span>
        </summary>
        <div className="mt-2.5">
          {auditEntries.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-[#9AAEC5]">
              No policy events in this session yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {auditEntries.slice(0, 6).map((entry) => (
                <li key={entry.id} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 dark:text-[#F2F6FC] truncate">
                      {entry.action}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5] shrink-0">
                      {entry.outcome}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#9AAEC5] truncate">
                    {entry.detail}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </>
  );

  return (
    <div
      data-mode={activeMode}
      className="min-h-[100dvh] lg:h-screen lg:overflow-hidden flex bg-[#F0F4FA] dark:bg-[#04070D] text-slate-900 dark:text-[#F0F6FF] transition-colors"
    >
      {/* Z3: Suspended Frosted Glass Navigation Dock */}
      {!focusView && (
        <aside
          aria-label="Primary workspace dock"
          className={`hidden lg:flex lg:flex-col lg:shrink-0 my-3 ml-3 rounded-2xl sarathi-glass-frosted transition-[width] duration-[220ms] ease-out ${
            sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[232px]'
          }`}
        >
          <div
            className={`h-14 flex items-center border-b border-slate-200/70 dark:border-[rgba(142,185,221,0.14)] ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <SarathiEmblem className="w-6 h-6 shrink-0" state={orbState} />
              {!sidebarCollapsed && (
                <span className="font-display font-semibold text-[14px] tracking-tight text-slate-900 dark:text-[#F2F6FC] whitespace-nowrap shrink-0">
                  SĀRATHI
                </span>
              )}
            </div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse navigation dock"
                title="Collapse dock"
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-[#F2F6FC] hover:bg-slate-100 dark:hover:bg-[#152236] rounded-lg transition-colors cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const shortcutHint = `⌘${idx + 1}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  title={`${item.label} (${shortcutHint})`}
                  aria-label={sidebarCollapsed ? `${item.label} (${shortcutHint})` : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  aria-keyshortcuts={`Meta+${idx + 1} Control+${idx + 1}`}
                  className={`relative w-full flex items-center gap-2 px-3 py-2.5 text-[13px] font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sidebarCollapsed ? 'justify-center px-2' : 'justify-between'
                  } ${
                    isActive
                      ? 'bg-[var(--sarathi-mode-soft)] text-slate-900 dark:text-[#F2F6FC] ring-1 ring-inset ring-[var(--sarathi-mode-border)]'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-[#9AAEC5] dark:hover:bg-[#152236]/80 dark:hover:text-[#F2F6FC]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[var(--sarathi-mode-accent)]"
                    />
                  )}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-[17px] h-[17px] shrink-0 ${
                        isActive
                          ? 'text-[var(--sarathi-mode-accent)]'
                          : 'text-slate-500 dark:text-[#9AAEC5]'
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <kbd className="font-mono text-[10px] text-slate-400 dark:text-[#9AAEC5]/70 shrink-0">
                      {shortcutHint}
                    </kbd>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-2.5 border-t border-slate-200/70 dark:border-[rgba(142,185,221,0.14)] space-y-2.5">
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  aria-label="Expand navigation dock"
                  title="Expand dock"
                  className="p-2 text-slate-600 dark:text-[#DCE6F3] bg-slate-100/80 dark:bg-[#101A29] hover:bg-slate-200/80 dark:hover:bg-[#18263C] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl transition-colors cursor-pointer"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Open command palette"
                  title="Command Palette (⌘K)"
                  className="p-2 text-slate-600 dark:text-[#DCE6F3] bg-slate-100/80 dark:bg-[#101A29] hover:bg-slate-200/80 dark:hover:bg-[#18263C] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl transition-colors cursor-pointer"
                >
                  <Command className="w-4 h-4 text-[var(--sarathi-mode-accent)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="p-2 text-slate-600 dark:text-[#DCE6F3] bg-slate-100/80 dark:bg-[#101A29] hover:bg-slate-200/80 dark:hover:bg-[#18263C] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[#F7BC65]" />
                  ) : (
                    <Moon className="w-4 h-4 text-indigo-700" />
                  )}
                </button>
                <AccentThemeSelector
                  accentTheme={accentTheme}
                  onChangeAccentTheme={setAccentTheme}
                  align="left"
                  orientation="column"
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] bg-slate-100/80 dark:bg-[#101A29] hover:bg-slate-200/80 dark:hover:bg-[#18263C] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Command className="w-3.5 h-3.5 text-[var(--sarathi-mode-accent)] shrink-0" />
                      <span>Commands</span>
                    </span>
                    <kbd className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5] shrink-0">
                      ⌘K
                    </kbd>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                      title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                      className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] bg-slate-100/80 dark:bg-[#101A29] hover:bg-slate-200/80 dark:hover:bg-[#18263C] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl transition-colors cursor-pointer"
                    >
                      {theme === 'dark' ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-[#F7BC65] shrink-0" />
                          <span className="truncate">Light</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                          <span className="truncate">Dark</span>
                        </>
                      )}
                    </button>
                    <AccentThemeSelector
                      accentTheme={accentTheme}
                      onChangeAccentTheme={setAccentTheme}
                      align="right"
                      orientation="row"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#9AAEC5] space-y-0.5 px-1">
                  <div className="font-medium text-slate-700 dark:text-[#F2F6FC]">
                    Your Intelligence. Your World.
                  </div>
                  <div>M0–M5 Prototype · Ephemeral</div>
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-[#04070D]/72 backdrop-blur-[5px]"
            onClick={() => {
              setMobileMenuOpen(false);
              mobileMenuBtnRef.current?.focus();
            }}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] sarathi-glass-overlay !border-y-0 !border-l-0 h-full flex flex-col">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[rgba(142,185,221,0.14)]">
              <div className="flex items-center gap-2.5">
                <SarathiEmblem className="w-6 h-6 shrink-0" state={orbState} />
                <span className="font-display font-semibold text-[15px] text-slate-900 dark:text-[#F2F6FC] whitespace-nowrap shrink-0">
                  PROJECT SĀRATHI
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  mobileMenuBtnRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[var(--sarathi-mode-soft)] text-slate-900 dark:text-[#F2F6FC] ring-1 ring-inset ring-[var(--sarathi-mode-border)]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9AAEC5] dark:hover:bg-[#152236] dark:hover:text-[#F2F6FC]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[var(--sarathi-mode-accent)]' : ''
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-[rgba(142,185,221,0.14)] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPaletteOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] bg-slate-100 dark:bg-[#101A29] border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl cursor-pointer"
              >
                <Command className="w-3.5 h-3.5 text-[var(--sarathi-mode-accent)]" />
                <span>Commands</span>
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] bg-slate-100 dark:bg-[#101A29] border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[#F7BC65] shrink-0" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
                <AccentThemeSelector
                  accentTheme={accentTheme}
                  onChangeAccentTheme={setAccentTheme}
                  align="right"
                  orientation="row"
                />
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Zone B: Slim Top Intelligence / Status Bar (~60px) */}
        <header className="h-[60px] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 sarathi-glass-frosted !rounded-none !border-x-0 !border-t-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden shrink-0">
                <SarathiEmblem className="w-5 h-5" state={orbState} />
              </span>
              <span className="font-display font-semibold text-sm tracking-tight text-slate-900 dark:text-[#F2F6FC] whitespace-nowrap shrink-0">
                SĀRATHI
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-[rgba(142,185,221,0.28)]" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-xs font-medium text-slate-600 dark:text-[#9AAEC5] truncate">
                {activeView === 'companion' ? (
                  <>
                    <span className="capitalize text-[var(--sarathi-mode-accent)]">{activeMode}</span>
                    {activeMode === 'companion' ? ` / ${persona}` : ''}
                  </>
                ) : (
                  currentNav.label
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Single honest provider status (no duplication inside CompanionView) */}
            <span
              className={`hidden md:inline text-xs font-medium whitespace-nowrap ${
                health === null
                  ? 'text-slate-500 dark:text-[#9AAEC5]'
                  : health.aiConfigured
                    ? 'text-emerald-700 dark:text-[#35D49A]'
                    : 'text-amber-700 dark:text-[#F7BC65]'
              }`}
            >
              {health === null
                ? 'Checking status...'
                : health.aiConfigured
                  ? 'Cloud AI ready'
                  : 'Provider unconfigured'}
            </span>
            <span
              className="hidden md:inline h-3.5 w-px bg-slate-200 dark:bg-[rgba(142,185,221,0.18)]"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setFocusView((prev) => !prev)}
              aria-pressed={focusView}
              aria-label={focusView ? 'Exit focus view' : 'Enter focus view'}
              title={focusView ? 'Exit Focus View (Esc)' : 'Focus View — hide dock & inspector'}
              className={`hidden lg:inline-flex items-center justify-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                focusView
                  ? 'bg-[var(--sarathi-mode-soft)] text-[var(--sarathi-mode-accent)] border-[var(--sarathi-mode-border)]'
                  : 'bg-white/70 dark:bg-[#101A29]/80 text-slate-600 dark:text-[#9AAEC5] border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:text-slate-900 dark:hover:text-[#F2F6FC] hover:bg-slate-100 dark:hover:bg-[#18263C]'
              }`}
            >
              {focusView ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline">{focusView ? 'Exit Focus' : 'Focus'}</span>
            </button>

            <button
              ref={contextRailBtnRef}
              type="button"
              onClick={() => {
                if (focusView) setFocusView(false);
                setContextPanelOpen((prev) => !prev);
              }}
              aria-pressed={contextPanelOpen && !focusView}
              aria-label="Toggle contextual inspector rail"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                contextPanelOpen && !focusView
                  ? 'bg-[var(--sarathi-mode-soft)] text-slate-900 dark:text-[#F2F6FC] border-[var(--sarathi-mode-border)]'
                  : 'bg-white/70 dark:bg-[#101A29]/80 text-slate-700 dark:text-[#DCE6F3] border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:bg-slate-100 dark:hover:bg-[#18263C]'
              }`}
            >
              <PanelRight
                className={`w-3.5 h-3.5 ${
                  contextPanelOpen && !focusView ? 'text-[var(--sarathi-mode-accent)]' : ''
                }`}
              />
              <span className="hidden sm:inline">Inspector</span>
            </button>

            {/* Neutral primary action — never styled as destructive red/rose */}
            <button
              type="button"
              onClick={() => {
                handleClearSession();
                setActiveView('companion');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-[#152236] dark:hover:bg-[#1C2C45] dark:text-[#F2F6FC] dark:border dark:border-[rgba(142,185,221,0.22)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Session</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </header>

        {/* Zone C + Zone D */}
        <div className="flex-1 flex min-h-0">
          <main
            className={`flex-1 min-w-0 min-h-0 ${
              activeView === 'companion'
                ? 'sarathi-ambient-canvas lg:overflow-hidden overflow-y-auto'
                : 'overflow-y-auto'
            }`}
          >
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
                onClearAllMemory={handleClearAllMemory}
                onSendMessage={handleSendMessage}
                onRetryLast={handleRetryLast}
                onRegenerateLast={handleRegenerateLast}
                onEditUserMessage={handleEditUserMessage}
                onCancelRequest={handleCancelRequest}
                onRequestClearSession={handleClearSession}
                onProposeAction={handleProposeAction}
                onResolveProposal={handleResolveProposal}
                onConfirmExportSession={handleConfirmExportSession}
                onRecordOperatorSimEvent={handleRecordOperatorSimEvent}
                onListeningChange={setIsListeningOrb}
                onTogglePermission={handleTogglePermission}
                onAuditEvent={appendAudit}
                onOpenPrivacyControls={() => setActiveView('governance')}
                onToggleContextPanel={() => {
                  if (focusView) setFocusView(false);
                  setContextPanelOpen((prev) => !prev);
                }}
                composerDraft={composerDraft}
                onChangeComposerDraft={setComposerDraft}
                untrustedLabel={untrustedLabel}
                onChangeUntrustedLabel={setUntrustedLabel}
                untrustedText={untrustedText}
                onChangeUntrustedText={setUntrustedText}
                fileLoadNotice={fileLoadNotice}
                onChangeFileLoadNotice={setFileLoadNotice}
                operatorProposals={operatorProposals}
                onChangeOperatorProposals={setOperatorProposals}
                stepRunStates={stepRunStates}
                onChangeStepRunStates={setStepRunStates}
                abortedMsgPlans={abortedMsgPlans}
                onChangeAbortedMsgPlans={setAbortedMsgPlans}
                speechLang={speechLang}
                onChangeSpeechLang={setSpeechLang}
                voiceOutputEnabled={voiceOutputEnabled}
                onChangeVoiceOutputEnabled={setVoiceOutputEnabled}
                orbState={orbState}
                isLoading={isLoading}
                isStreamingReply={isStreamingReply}
                errorState={errorState}
                health={health}
                permissions={permissions}
              />
            )}

            <Suspense
              fallback={
                <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-10 space-y-4">
                  <div className="h-6 bg-slate-200 dark:bg-[#101A29] rounded-lg w-1/3 animate-pulse" />
                  <div className="h-32 bg-slate-100 dark:bg-[#101A29]/70 rounded-xl w-full animate-pulse" />
                </div>
              }
            >
              {activeView === 'capabilities' && <CapabilityCoverageView />}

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

              {activeView === 'integrations' && (
                <GoogleWorkspaceView onAuditEvent={appendAudit} />
              )}
            </Suspense>
          </main>

          {/* Zone D: Glass Intelligence Inspector (Floating Desktop Rail + Mobile Slide-Over) */}
          {contextPanelOpen && !focusView && (
            <>
              <aside
                aria-label="Session context and policy inspector"
                className="w-[316px] shrink-0 my-3 mr-3 rounded-2xl sarathi-glass-readable p-5 overflow-y-auto hidden md:flex md:flex-col gap-4"
              >
                {contextRailBody}
              </aside>
              <div
                className="fixed inset-0 z-40 md:hidden flex justify-end"
                role="dialog"
                aria-modal="true"
                aria-label="Session context and policy inspector"
              >
                <div
                  className="fixed inset-0 bg-[#04070D]/72 backdrop-blur-[5px]"
                  onClick={() => {
                    setContextPanelOpen(false);
                    contextRailBtnRef.current?.focus();
                  }}
                  aria-hidden="true"
                />
                <aside className="relative z-50 w-[316px] max-w-[88vw] h-full sarathi-glass-overlay !border-y-0 !border-r-0 p-5 overflow-y-auto flex flex-col gap-4">
                  {contextRailBody}
                </aside>
              </div>
            </>
          )}
        </div>
      </div>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveView}
        onSwitchMode={setActiveMode}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onChangeAccentTheme={setAccentTheme}
        onToggleContextPanel={() => {
          if (focusView) setFocusView(false);
          setContextPanelOpen((prev) => !prev);
        }}
        focusView={focusView}
        onToggleFocusView={() => setFocusView((prev) => !prev)}
        onNewSession={() => {
          handleClearSession();
          setActiveView('companion');
        }}
      />
    </div>
  );
}

export default App;

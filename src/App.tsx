import { useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Compass,
  Menu,
  MessageSquare,
  Plus,
  Shield,
  X,
} from 'lucide-react';
import { CompanionView } from './components/CompanionView';
import { GateAuditView } from './components/GateAuditView';
import { GovernanceView } from './components/GovernanceView';
import { RoadmapView } from './components/RoadmapView';
import { SarathiEmblem } from './components/SarathiEmblem';
import { DEFAULT_PERMISSION_SCOPES } from './data/projectBaseline';
import type {
  AuditEntry,
  ChatMessage,
  HealthStatus,
  PermissionScope,
  RepoDoc,
  WorkspaceView,
} from './types/sarathi';

const CHECKED_STORAGE_KEY = 'sarathi_gate0_local_review_v1';

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  breadcrumb: string;
  icon: typeof MessageSquare;
}> = [
  { id: 'companion', label: 'Companion', breadcrumb: 'Workspace / Companion', icon: MessageSquare },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [docs, setDocs] = useState<RepoDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; code?: string } | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatRequestIdRef = useRef(0);

  const [permissions, setPermissions] = useState<PermissionScope[]>(DEFAULT_PERMISSION_SCOPES);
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
    let active = true;
    async function loadInitialData() {
      try {
        const [healthRes, docsRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/docs'),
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
  }, []);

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

  async function dispatchChat(conversation: ChatMessage[]) {
    const requestId = ++chatRequestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorState(null);

    try {
      const grantedPermissions = permissions.filter((p) => p.granted).map((p) => p.label);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: conversation.map((m) => ({ role: m.role, text: m.text })),
          workspaceContext: {
            activeView,
            grantedPermissions,
          },
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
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

  async function handleSendMessage(text: string) {
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatClockTime(),
    };
    const nextConversation = [...messages, userMsg];
    setMessages(nextConversation);
    await dispatchChat(nextConversation);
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

  async function handleConfirmExportSession() {
    const res = await fetch('/api/action-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionId: 'export-session-brief', confirmed: true }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Server rejected action confirmation.');
    }

    const markdown = [
      '# PROJECT SĀRATHI — Session Brief',
      `Exported: ${new Date().toISOString()}`,
      `Retention Boundary: Ephemeral in-session (M2 First Slice)`,
      '',
      ...messages.map((m) => `### ${m.role === 'user' ? 'User' : 'Sārathi'} (${m.timestamp})\n\n${m.text}\n`),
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

    appendAudit(
      'Export Session Brief',
      'Confirmed',
      `Exported ${messages.length} message(s) after explicit SEC-005 confirmation`,
    );
  }

  function handleTogglePermission(id: string) {
    setPermissions((prev) =>
      prev.map((perm) => {
        if (perm.id !== id || perm.id === 'workspace-actions') return perm;
        const nextGranted = !perm.granted;
        appendAudit(
          `Permission: ${perm.label}`,
          nextGranted ? 'Granted' : 'Revoked',
          `User ${nextGranted ? 'enabled' : 'revoked'} slice permission`,
        );
        return { ...perm, granted: nextGranted };
      }),
    );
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

  const currentNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          <SarathiEmblem className="w-6 h-6 text-indigo-900 shrink-0" />
          <span className="font-display font-semibold text-base tracking-tight text-slate-900 whitespace-nowrap shrink-0">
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
                    ? 'bg-indigo-50 text-indigo-950'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-800' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">Your Intelligence. Your World.</div>
          <div>M2 First Slice · Cloud AI Only</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <SarathiEmblem className="w-6 h-6 text-indigo-900 shrink-0" />
                <span className="font-display font-semibold text-base text-slate-900 whitespace-nowrap shrink-0">
                  PROJECT SĀRATHI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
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
                        ? 'bg-indigo-50 text-indigo-950'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-700 truncate">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-900 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              onSendMessage={handleSendMessage}
              onRetryLast={handleRetryLast}
              onCancelRequest={handleCancelRequest}
              onRequestClearSession={handleClearSession}
              onConfirmExportSession={handleConfirmExportSession}
              isLoading={isLoading}
              errorState={errorState}
              health={health}
              permissions={permissions}
            />
          )}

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
    </div>
  );
}

export default App;

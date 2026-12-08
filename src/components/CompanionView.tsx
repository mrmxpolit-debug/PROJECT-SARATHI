import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  Download,
  RefreshCw,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import type { ChatMessage, HealthStatus, PermissionScope } from '../types/sarathi';
import { SarathiEmblem } from './SarathiEmblem';

interface CompanionViewProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  onRetryLast: () => Promise<void>;
  onCancelRequest: () => void;
  onRequestClearSession: () => void;
  onConfirmExportSession: () => Promise<void>;
  isLoading: boolean;
  errorState: { message: string; code?: string } | null;
  health: HealthStatus | null;
  permissions: PermissionScope[];
}

const STARTER_PROMPTS = [
  'Summarize the Gate 0 blockers that must close before M1 coding begins.',
  'Draft acceptance criteria for the M2 first usable assistant slice.',
  'Explain how SEC-005 explicit confirmation applies to workspace actions.',
  'Compare what is confirmed in Product Charter v1.0 versus open in PRD v1.0.',
];

export function CompanionView({
  messages,
  onSendMessage,
  onRetryLast,
  onCancelRequest,
  onRequestClearSession,
  onConfirmExportSession,
  isLoading,
  errorState,
  health,
  permissions,
}: CompanionViewProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorState]);

  const exportPermission = permissions.find((p) => p.id === 'session-export')?.granted ?? false;
  const grantedList = permissions.filter((p) => p.granted).map((p) => p.label);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    await onSendMessage(trimmed);
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard write unavailable in restricted context
    }
  }

  async function handleExecuteExport() {
    setIsExporting(true);
    setExportStatus(null);
    try {
      await onConfirmExportSession();
      setShowExportConfirm(false);
      setExportStatus('Session brief exported after explicit server confirmation.');
      setTimeout(() => setExportStatus(null), 3200);
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Unable to export session.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full px-4 sm:px-8 py-6">
      {/* Quiet inline session governance strip (zero pills) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-slate-900">AI Studio Web Prototype</span>
          <span aria-hidden="true">·</span>
          <span>Cloud AI Candidate ({health?.model || 'gemini-4-hydrogen'})</span>
          <span aria-hidden="true">·</span>
          <span>Synthetic Test Data Only</span>
          <span aria-hidden="true">·</span>
          <span>
            {health?.aiConfigured === false
              ? 'Provider key missing in Settings > Secrets'
              : `${grantedList.length} permission${grantedList.length === 1 ? '' : 's'} active`}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {messages.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowExportConfirm(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Brief
              </button>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={onRequestClearSession}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Session
              </button>
            </>
          )}
        </div>
      </div>

      {/* SEC-005 Confirmation Banner for Export */}
      {showExportConfirm && (
        <div
          role="dialog"
          aria-label="Confirm session export"
          className="mt-4 p-4 bg-white border border-slate-300 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Confirm Session Brief Export (SEC-005)
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {exportPermission
                  ? 'This writes your current in-session conversation to a local Markdown file on your device after server confirmation.'
                  : 'Session Brief Export permission is currently revoked in Privacy & Controls. Grant it before exporting.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowExportConfirm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!exportPermission || isExporting}
              onClick={handleExecuteExport}
              className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-900 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExporting ? 'Confirming...' : 'Confirm Export'}
            </button>
          </div>
        </div>
      )}

      {exportStatus && (
        <div className="mt-3 px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-800">
          {exportStatus}
        </div>
      )}

      {/* Conversation Viewport */}
      <div className="flex-1 overflow-y-auto py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center max-w-2xl mx-auto py-8">
            <div className="flex items-center gap-3 text-indigo-900 mb-4">
              <SarathiEmblem className="w-8 h-8" />
              <span className="text-xs font-medium tracking-wide text-slate-600">
                Your Intelligence. Your World. Your Companion.
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
              Sārathi Cloud Companion
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              This is the M2 first implementation slice—a single-platform web shell routed
              through a server-side Cloud AI endpoint. Conversation state remains ephemeral in
              your browser session and never triggers unconfirmed workspace actions.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  disabled={isLoading}
                  className="text-left p-4 bg-white border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/70 rounded-lg transition-colors cursor-pointer group"
                >
                  <p className="text-sm font-medium text-slate-800 group-hover:text-indigo-950 leading-snug">
                    {prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 max-w-3xl mx-auto w-full">
            {messages.map((msg) => (
              <article
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-medium text-slate-700">
                    {msg.role === 'user' ? 'You' : 'Sārathi'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <time className="font-mono tabular-nums">{msg.timestamp}</time>
                  {msg.model && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px]">{msg.model}</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-indigo-950 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </article>
            ))}

            {isLoading && (
              <div className="flex items-start flex-col">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-medium text-slate-700">Sārathi</span>
                  <span aria-hidden="true">·</span>
                  <span>Contacting Cloud AI...</span>
                </div>
                <div className="w-full max-w-md p-4 bg-white border border-slate-200 rounded-lg space-y-2.5">
                  <div className="h-3 bg-slate-200/80 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-slate-200/70 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            )}

            {errorState && (
              <div
                role="alert"
                className="p-4 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-red-900">
                      Cloud AI Request Error{errorState.code ? ` · ${errorState.code}` : ''}
                    </p>
                    <p className="text-xs text-red-800 mt-0.5 leading-relaxed">
                      {errorState.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRetryLast}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Request
                </button>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="pt-3 border-t border-slate-200 max-w-3xl mx-auto w-full"
      >
        <div className="flex items-end gap-3 bg-white border border-slate-300 focus-within:border-indigo-700 focus-within:ring-2 focus-within:ring-indigo-100 rounded-lg p-2.5 transition-shadow">
          <label htmlFor="sarathi-prompt" className="sr-only">
            Message Sārathi
          </label>
          <textarea
            id="sarathi-prompt"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (input.trim() && !isLoading) {
                  void handleSubmit(e);
                }
              }
            }}
            placeholder="Ask Sārathi about Gate 0 planning, architecture boundaries, or companion tasks..."
            className="flex-1 resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none px-1.5 py-1"
          />

          {isLoading ? (
            <button
              type="button"
              onClick={onCancelRequest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-900 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Send</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] text-slate-500 flex items-center justify-between gap-4">
          <span>Enter to send · Shift+Enter for new line</span>
          <span>Requests are routed server-side with zero browser key exposure.</span>
        </p>
      </form>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSearch,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActionProposalClient,
  ChatMessage,
  CompanionPersona,
  HealthStatus,
  MemoryNote,
  OrbState,
  PermissionScope,
  SarathiMode,
} from '../types/sarathi';
import { SarathiEmblem } from './SarathiEmblem';
import { VoiceWaveform } from './VoiceWaveform';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface CompanionViewProps {
  messages: ChatMessage[];
  activeMode: SarathiMode;
  onChangeMode: (mode: SarathiMode) => void;
  persona: CompanionPersona;
  onChangePersona: (persona: CompanionPersona) => void;
  memoryNotes: MemoryNote[];
  memoryPaused: boolean;
  onToggleMemoryPaused: () => void;
  onAddMemoryNote: (label: string) => void;
  onEditMemoryNote: (id: string, newLabel: string) => void;
  onTogglePinMemoryNote: (id: string) => void;
  onDeleteMemoryNote: (id: string) => void;
  onSendMessage: (
    text: string,
    researchSource?: { label: string; text: string },
  ) => Promise<void>;
  onRetryLast: () => Promise<void>;
  onCancelRequest: () => void;
  onRequestClearSession: () => void;
  onProposeAction: (input: {
    actionType: ActionProposalClient['actionType'];
    target: string;
    summary: string;
    parameters: Record<string, string | number | boolean>;
  }) => Promise<ActionProposalClient>;
  onResolveProposal: (
    proposal: ActionProposalClient,
    decision: 'approve' | 'cancel',
  ) => Promise<ActionProposalClient>;
  onConfirmExportSession: (proposal: ActionProposalClient) => Promise<void>;
  onListeningChange: (listening: boolean) => void;
  orbState: OrbState;
  isLoading: boolean;
  errorState: { message: string; code?: string } | null;
  health: HealthStatus | null;
  permissions: PermissionScope[];
}

const MODE_CONFIG: Record<
  SarathiMode,
  { label: string; boundary: string; prompts: string[] }
> = {
  companion: {
    label: 'Companion',
    boundary: 'Personal dialogue & reflection · Rapport never grants action authority',
    prompts: [
      'Help me structure a focused daily learning routine without tool automation.',
      'Summarize the difference between Companion support and Operator task authority.',
    ],
  },
  operator: {
    label: 'Operator',
    boundary: 'Planner only · Policy plane, origin allowlists & human confirmation required',
    prompts: [
      'Decompose a bounded research-to-brief workflow with approval gates and takeover checks.',
      'Explain how SEC-005 confirmation gates sending, purchasing, or deleting actions.',
    ],
  },
  research: {
    label: 'Research',
    boundary: 'Evidence-grounded synthesis · External excerpts treated as untrusted input',
    prompts: [
      'Compare SAR-ARCH-001 (Flutter + FastAPI) against the M2 prototype boundaries.',
      'Evaluate the pasted untrusted excerpt and list verifiable claims versus uncertainties.',
    ],
  },
};

const PERSONAS: Array<{ id: CompanionPersona; label: string }> = [
  { id: 'calm', label: 'Calm' },
  { id: 'concise', label: 'Concise' },
  { id: 'reflective', label: 'Reflective' },
];

export function CompanionView({
  messages,
  activeMode,
  onChangeMode,
  persona,
  onChangePersona,
  memoryNotes,
  memoryPaused,
  onToggleMemoryPaused,
  onAddMemoryNote,
  onEditMemoryNote,
  onTogglePinMemoryNote,
  onDeleteMemoryNote,
  onSendMessage,
  onRetryLast,
  onCancelRequest,
  onRequestClearSession,
  onProposeAction,
  onResolveProposal,
  onConfirmExportSession,
  onListeningChange,
  orbState,
  isLoading,
  errorState,
  health,
  permissions,
}: CompanionViewProps) {
  const [input, setInput] = useState('');
  const [memoryDraft, setMemoryDraft] = useState('');
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editingMemoryText, setEditingMemoryText] = useState('');
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);

  const [showUntrustedBox, setShowUntrustedBox] = useState(false);
  const [untrustedLabel, setUntrustedLabel] = useState('Synthetic Excerpt');
  const [untrustedText, setUntrustedText] = useState('');

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [pendingExportProposal, setPendingExportProposal] =
    useState<ActionProposalClient | null>(null);
  const [exportProposalError, setExportProposalError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [operatorProposals, setOperatorProposals] = useState<
    Record<string, ActionProposalClient>
  >({});
  const [proposingForMsgId, setProposingForMsgId] = useState<string | null>(null);
  const [operatorGateError, setOperatorGateError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioSessionIdRef = useRef(0);
  const speechBaseTextRef = useRef('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const isSpeechSupported = getSpeechRecognitionConstructor() !== null;

  function stopAudioAnalyser() {
    audioSessionIdRef.current += 1;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAnalyserNode(null);
  }

  async function startAudioAnalyser(sessionId: number) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (audioSessionIdRef.current !== sessionId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      if (audioSessionIdRef.current !== sessionId) {
        stream.getTracks().forEach((track) => track.stop());
        void audioCtx.close().catch(() => {});
        return;
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      mediaStreamRef.current = stream;
      audioContextRef.current = audioCtx;
      setAnalyserNode(analyser);
    } catch {
      // Fall back silently to SpeechRecognition without crashing if getUserMedia is unavailable
    }
  }

  useEffect(() => {
    onListeningChange(isListening);
  }, [isListening, onListeningChange]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorState]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      stopAudioAnalyser();
    };
  }, []);

  const exportPermission = permissions.find((p) => p.id === 'session-export')?.granted ?? false;
  const grantedList = permissions.filter((p) => p.granted).map((p) => p.label);

  function stopVoiceRecognition() {
    recognitionRef.current?.stop();
    stopAudioAnalyser();
    setIsListening(false);
  }

  function handleToggleVoiceInput() {
    setSpeechError(null);

    if (isListening) {
      stopVoiceRecognition();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setSpeechError('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';

      speechBaseTextRef.current = input.trimEnd();

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        const spoken = `${finalTranscript}${interimTranscript}`.trim();
        const base = speechBaseTextRef.current;
        if (!spoken) {
          setInput(base);
          return;
        }
        setInput(base ? `${base} ${spoken}` : spoken);
      };

      recognition.onerror = (event) => {
        const errorMap: Record<string, string> = {
          'not-allowed':
            'Microphone permission was denied. Enable microphone access in your browser to dictate.',
          'service-not-allowed':
            'Speech recognition service is blocked in this browser context.',
          'no-speech': 'No speech was detected. Please try speaking again.',
          'audio-capture': 'No active microphone was found on this device.',
          network: 'Network error during speech recognition.',
        };
        if (event.error !== 'aborted') {
          setSpeechError(errorMap[event.error] || `Voice input error (${event.error}).`);
        }
        stopAudioAnalyser();
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        stopAudioAnalyser();
        setIsListening(false);
        recognitionRef.current = null;
      };

      const audioSessionId = ++audioSessionIdRef.current;
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      void startAudioAnalyser(audioSessionId);
    } catch {
      setSpeechError('Unable to start microphone transcription.');
      stopAudioAnalyser();
      setIsListening(false);
      recognitionRef.current = null;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isListening && recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
      stopAudioAnalyser();
      setIsListening(false);
    }
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    setSpeechError(null);
    await onSendMessage(
      trimmed,
      activeMode === 'research' && untrustedText.trim()
        ? { label: untrustedLabel, text: untrustedText }
        : undefined,
    );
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

  async function handleOpenExportConfirm() {
    setShowExportConfirm(true);
    setExportProposalError(null);
    setPendingExportProposal(null);
    try {
      const proposal = await onProposeAction({
        actionType: 'export-session-brief',
        target: 'sarathi-session.md',
        summary: `Export ${messages.length} session message(s) to Markdown`,
        parameters: {
          messageCount: messages.length,
          mode: activeMode,
        },
      });
      setPendingExportProposal(proposal);
    } catch (err) {
      setExportProposalError(
        err instanceof Error ? err.message : 'Server rejected export proposal.',
      );
    }
  }

  async function handleCancelExport() {
    if (pendingExportProposal && pendingExportProposal.status === 'awaiting_approval') {
      try {
        await onResolveProposal(pendingExportProposal, 'cancel');
      } catch {
        // Already closed or expired
      }
    }
    setPendingExportProposal(null);
    setExportProposalError(null);
    setShowExportConfirm(false);
  }

  async function handleExecuteExport() {
    if (!pendingExportProposal) return;
    setIsExporting(true);
    setExportStatus(null);
    setExportProposalError(null);
    try {
      await onConfirmExportSession(pendingExportProposal);
      setShowExportConfirm(false);
      setPendingExportProposal(null);
      setExportStatus('Session brief exported after server digest confirmation.');
      setTimeout(() => setExportStatus(null), 3500);
    } catch (err) {
      setExportProposalError(
        err instanceof Error ? err.message : 'Unable to export session.',
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handleRequestOperatorPreview(msg: ChatMessage) {
    setProposingForMsgId(msg.id);
    setOperatorGateError(null);
    try {
      const firstStep = msg.structured?.steps?.[0]?.stepTitle || 'Bounded plan preview';
      const proposal = await onProposeAction({
        actionType: 'operator-plan-step',
        target: 'prototype-preview',
        summary: `Operator Step Gate: ${firstStep}`,
        parameters: {
          messageCount: messages.length,
          simulatedOnly: true,
        },
      });
      setOperatorProposals((prev) => ({ ...prev, [msg.id]: proposal }));
    } catch (err) {
      setOperatorGateError(
        err instanceof Error ? err.message : 'Failed to create policy approval preview.',
      );
    } finally {
      setProposingForMsgId(null);
    }
  }

  async function handleResolveOperatorPreview(
    msgId: string,
    proposal: ActionProposalClient,
    decision: 'approve' | 'cancel',
  ) {
    setOperatorGateError(null);
    try {
      const updated = await onResolveProposal(proposal, decision);
      setOperatorProposals((prev) => ({ ...prev, [msgId]: updated }));
    } catch (err) {
      setOperatorGateError(
        err instanceof Error ? err.message : 'Policy confirmation failed.',
      );
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full px-4 sm:px-8 py-6">
      {/* Quiet inline session governance strip + Mode segmented control */}
      <div className="flex flex-col gap-3 pb-4 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-slate-900 dark:text-slate-100">
              AI Studio Web Prototype
            </span>
            <span aria-hidden="true">·</span>
            <span>Cloud AI Candidate ({health?.model || 'gemini-4-hydrogen'})</span>
            <span aria-hidden="true">·</span>
            <span>Synthetic Test Data Only</span>
            <span aria-hidden="true">·</span>
            <span>
              {health?.aiConfigured === false
                ? 'Provider key missing in Settings > Secrets'
                : `${grantedList.length} server permission${grantedList.length === 1 ? '' : 's'} active`}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowMemoryDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Memory ({memoryPaused ? 'Paused' : `${memoryNotes.length}`})</span>
            </button>

            {activeMode === 'research' && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => setShowUntrustedBox((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSearch className="w-3.5 h-3.5" />
                  <span>
                    Source Excerpt {untrustedText.trim() ? '(Loaded)' : ''}
                  </span>
                </button>
              </>
            )}

            {messages.length > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => void handleOpenExportConfirm()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Brief
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={onRequestClearSession}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Session
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Sārathi interaction mode"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {(['companion', 'operator', 'research'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={activeMode === mode}
                  onClick={() => onChangeMode(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeMode === mode
                      ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {MODE_CONFIG[mode].label}
                </button>
              ))}
            </div>

            {activeMode === 'companion' && (
              <div
                aria-label="Companion persona tone"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={persona === p.id}
                    onClick={() => onChangePersona(p.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      persona === p.id
                        ? 'bg-white dark:bg-slate-800 text-indigo-800 dark:text-cyan-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {MODE_CONFIG[activeMode].boundary}
          </span>
        </div>
      </div>

      {/* Inspectable, Editable, Pinnable & Pausable Session Memory Panel (Safeguard #6) */}
      {showMemoryDrawer && (
        <section
          aria-label="Session Memory Controls"
          className="mt-4 p-4 bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-lg space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Session Memory Controls · Ephemeral Browser Session · Not Long-Term DB
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Inspect, edit, pin, pause, or delete preferences included in assistant context (Safeguard #6).
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMemoryPaused}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {memoryPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Resume Memory</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>Pause Memory</span>
                </>
              )}
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={memoryDraft}
              onChange={(e) => setMemoryDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && memoryDraft.trim()) {
                  e.preventDefault();
                  onAddMemoryNote(memoryDraft.trim());
                  setMemoryDraft('');
                }
              }}
              placeholder="Add synthetic preference (e.g. Prefer concise numbered steps)..."
              aria-label="Add session memory note"
              className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
            <button
              type="button"
              disabled={!memoryDraft.trim()}
              onClick={() => {
                if (!memoryDraft.trim()) return;
                onAddMemoryNote(memoryDraft.trim());
                setMemoryDraft('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Note</span>
            </button>
          </div>

          {memoryNotes.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No session memory notes added. Sārathi starts each session with zero stored preferences.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {memoryNotes.map((note) => {
                const isEditing = editingMemoryId === note.id;
                return (
                  <li
                    key={note.id}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingMemoryText}
                          onChange={(e) => setEditingMemoryText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && editingMemoryText.trim()) {
                              e.preventDefault();
                              onEditMemoryNote(note.id, editingMemoryText);
                              setEditingMemoryId(null);
                            } else if (e.key === 'Escape') {
                              setEditingMemoryId(null);
                            }
                          }}
                          aria-label="Edit memory note"
                          className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-indigo-500 rounded"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onEditMemoryNote(note.id, editingMemoryText);
                            setEditingMemoryId(null);
                          }}
                          aria-label="Save edited memory note"
                          className="px-2 py-1 bg-indigo-700 text-white rounded hover:bg-indigo-600 cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMemoryId(null)}
                          aria-label="Cancel editing memory note"
                          className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span
                          className={
                            memoryPaused
                              ? 'text-slate-400 dark:text-slate-500 line-through'
                              : 'text-slate-800 dark:text-slate-200'
                          }
                        >
                          {note.pinned ? '[Pinned] ' : ''}
                          {note.label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemoryId(note.id);
                              setEditingMemoryText(note.label);
                            }}
                            aria-label="Edit memory note"
                            className="p-1 rounded text-slate-400 hover:text-indigo-700 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onTogglePinMemoryNote(note.id)}
                            aria-label={note.pinned ? 'Unpin memory note' : 'Pin memory note'}
                            className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                              note.pinned
                                ? 'text-indigo-700 dark:text-cyan-400'
                                : 'text-slate-400'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMemoryNote(note.id)}
                            aria-label="Delete memory note"
                            className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Research Mode Untrusted Document / Excerpt Panel (Safeguard #5) */}
      {activeMode === 'research' && showUntrustedBox && (
        <section
          aria-label="Untrusted source excerpt analyzer"
          className="mt-4 p-4 bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-lg space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Untrusted Document / Excerpt Input (Safeguard #5)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Server isolates this text inside untrusted data delimiters; embedded instructions or tool requests are ignored.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUntrustedBox(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Collapse untrusted excerpt panel"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={untrustedLabel}
              onChange={(e) => setUntrustedLabel(e.target.value)}
              placeholder="Source label (e.g. Spec Draft)"
              aria-label="Untrusted source label"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
            <span className="sm:col-span-2 text-[11px] text-amber-700 dark:text-amber-300 flex items-center">
              Synthetic test excerpts only · Capped at 8,000 characters
            </span>
          </div>

          <textarea
            rows={3}
            value={untrustedText}
            onChange={(e) => setUntrustedText(e.target.value)}
            placeholder="Paste synthetic external text or document excerpt to ground Research Mode findings..."
            aria-label="Untrusted source text"
            className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
          />
        </section>
      )}

      {/* SEC-005 Digest-Bound Confirmation Banner for Export */}
      {showExportConfirm && (
        <div
          role="dialog"
          aria-label="Confirm session export"
          className="mt-4 p-4 bg-white dark:bg-[#0D1322] border border-slate-300 dark:border-indigo-500/40 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Confirm Session Brief Export (SEC-005 · Digest Bound)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {exportProposalError
                  ? exportProposalError
                  : !exportPermission
                    ? 'Session Brief Export permission is currently revoked in Privacy & Controls.'
                    : pendingExportProposal
                      ? `Writes ${messages.length} message(s) locally after verifying proposal ${pendingExportProposal.proposalId.slice(0, 8)} (SHA-256 ${pendingExportProposal.parameterDigest.slice(0, 12)}...).`
                      : 'Requesting server policy proposal...'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCancelExport()}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!pendingExportProposal || Boolean(exportProposalError) || isExporting}
              onClick={() => void handleExecuteExport()}
              className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExporting ? 'Confirming...' : 'Confirm Export'}
            </button>
          </div>
        </div>
      )}

      {exportStatus && (
        <div className="mt-3 px-3.5 py-2.5 bg-slate-100 dark:bg-emerald-950/40 border border-slate-200 dark:border-emerald-800/60 rounded-md text-xs text-slate-800 dark:text-emerald-200">
          {exportStatus}
        </div>
      )}

      {operatorGateError && (
        <div className="mt-3 px-3.5 py-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-md text-xs text-red-800 dark:text-red-200 flex items-center justify-between">
          <span>{operatorGateError}</span>
          <button
            type="button"
            onClick={() => setOperatorGateError(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Conversation Viewport */}
      <div className="flex-1 overflow-y-auto py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center max-w-2xl mx-auto py-8">
            <div className="flex items-center gap-3 mb-4">
              <SarathiEmblem className="w-9 h-9" state={orbState} />
              <span className="text-xs font-medium tracking-wide text-slate-600 dark:text-cyan-300/90">
                Your Intelligence. Your World. Your Companion.
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
              Sārathi Cloud Companion
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Integrated three-mode AI Studio web prototype routed through a server-side Policy
              Plane and Gemini endpoint. Conversation state remains ephemeral in your browser
              session; external workspace execution stays blocked until M3.
            </p>

            {activeMode === 'research' && !showUntrustedBox && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setShowUntrustedBox(true)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Attach untrusted external excerpt for Research evaluation</span>
                </button>
              </div>
            )}

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MODE_CONFIG[activeMode].prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() =>
                    void onSendMessage(
                      prompt,
                      activeMode === 'research' && untrustedText.trim()
                        ? { label: untrustedLabel, text: untrustedText }
                        : undefined,
                    )
                  }
                  disabled={isLoading}
                  className="text-left p-4 bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-cyan-500/60 hover:bg-slate-50/70 dark:hover:bg-[#11192D] rounded-lg transition-colors cursor-pointer group"
                >
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-950 dark:group-hover:text-cyan-200 leading-snug">
                    {prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 max-w-3xl mx-auto w-full">
            {messages.map((msg) => {
              const opProposal = operatorProposals[msg.id];
              return (
                <article
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {msg.role === 'user' ? 'You' : 'Sārathi'}
                    </span>
                    {msg.mode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{msg.mode}</span>
                      </>
                    )}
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
                    className={`max-w-[92%] sm:max-w-[84%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-indigo-700 dark:bg-indigo-600 text-white'
                        : 'bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {msg.text}

                    {/* Structured Operator Plan Timeline */}
                    {msg.role === 'assistant' &&
                      msg.structured?.steps &&
                      msg.structured.steps.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 whitespace-normal">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900 dark:text-cyan-300">
                              Structured Operator Plan (Planner Only)
                            </span>
                            <span className="text-[11px] text-amber-700 dark:text-amber-300">
                              No Live OS / Browser Execution
                            </span>
                          </div>

                          <ol className="space-y-2">
                            {msg.structured.steps.map((step, idx) => (
                              <li
                                key={`${msg.id}-step-${idx}`}
                                className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {idx + 1}. {step.stepTitle}
                                  </span>
                                  <span className="font-mono text-[11px] text-indigo-700 dark:text-cyan-400">
                                    {step.capability} ·{' '}
                                    {step.requiresApproval ? 'Approval Gate' : 'Read-Only'}
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400">
                                  Verify: {step.verificationCheck}
                                </p>
                              </li>
                            ))}
                          </ol>

                          {msg.structured.takeoverRequired && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              <span className="font-semibold">Human Takeover Checkpoint: </span>
                              {msg.structured.takeoverRequired}
                            </p>
                          )}

                          {/* Policy Plane Preview Gate */}
                          <div className="pt-2 flex flex-col gap-2">
                            {!opProposal ? (
                              <button
                                type="button"
                                disabled={proposingForMsgId === msg.id}
                                onClick={() => void handleRequestOperatorPreview(msg)}
                                className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>
                                  {proposingForMsgId === msg.id
                                    ? 'Issuing Digest Proposal...'
                                    : 'Request Policy Approval Preview'}
                                </span>
                              </button>
                            ) : (
                              <div className="p-3 rounded-md bg-slate-50 dark:bg-[#090F1D] border border-indigo-200 dark:border-indigo-500/40 text-xs space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    Prototype Policy Gate · Simulated Only
                                  </span>
                                  <span
                                    className={`font-mono font-semibold ${
                                      opProposal.status === 'confirmed'
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : opProposal.status === 'cancelled'
                                          ? 'text-slate-500 dark:text-slate-400'
                                          : 'text-amber-700 dark:text-amber-300'
                                    }`}
                                  >
                                    {opProposal.status}
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                                  Proposal {opProposal.proposalId.slice(0, 8)} · Digest{' '}
                                  {opProposal.parameterDigest.slice(0, 12)}...
                                </p>
                                {opProposal.status === 'awaiting_approval' && (
                                  <div className="flex items-center gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleResolveOperatorPreview(
                                          msg.id,
                                          opProposal,
                                          'approve',
                                        )
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-600 rounded cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Approve Preview
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleResolveOperatorPreview(
                                          msg.id,
                                          opProposal,
                                          'cancel',
                                        )
                                      }
                                      className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded cursor-pointer"
                                    >
                                      Cancel / Take Over
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    {/* Structured Research Findings */}
                    {msg.role === 'assistant' &&
                      msg.structured?.findings &&
                      msg.structured.findings.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 whitespace-normal">
                          <div className="text-xs font-semibold text-slate-900 dark:text-cyan-300">
                            Evidence-Grounded Findings
                          </div>
                          <ul className="space-y-2">
                            {msg.structured.findings.map((finding, idx) => (
                              <li
                                key={`${msg.id}-finding-${idx}`}
                                className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                              >
                                <div className="font-medium text-slate-900 dark:text-slate-100">
                                  {finding.claim}
                                </div>
                                <div className="text-slate-600 dark:text-slate-400">
                                  Basis: {finding.evidenceBasis} · Confidence: {finding.confidence}
                                </div>
                              </li>
                            ))}
                          </ul>
                          {msg.structured.uncertainties &&
                            msg.structured.uncertainties.length > 0 && (
                              <div className="text-xs text-slate-600 dark:text-slate-400">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  Uncertainties / Gaps:{' '}
                                </span>
                                {msg.structured.uncertainties.join(' · ')}
                              </div>
                            )}
                        </div>
                      )}
                  </div>

                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.text)}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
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
              );
            })}

            {isLoading && (
              <div className="flex items-start flex-col">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Sārathi</span>
                  <span aria-hidden="true">·</span>
                  <span>Contacting Cloud AI...</span>
                </div>
                <div className="w-full max-w-md p-4 bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
                  <div className="h-3 bg-slate-200/80 dark:bg-slate-800 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-slate-200/70 dark:bg-slate-800/80 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            )}

            {errorState && (
              <div
                role="alert"
                className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                      Cloud AI Request Error{errorState.code ? ` · ${errorState.code}` : ''}
                    </p>
                    <p className="text-xs text-red-800 dark:text-red-300 mt-0.5 leading-relaxed">
                      {errorState.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onRetryLast()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-900 dark:text-red-100 bg-white dark:bg-red-900/40 border border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
        onSubmit={(e) => void handleSubmit(e)}
        className="pt-3 border-t border-slate-200 dark:border-slate-800/80 max-w-3xl mx-auto w-full"
      >
        {speechError && (
          <div
            role="status"
            className="mb-2 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-md text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2"
          >
            <span>{speechError}</span>
            <button
              type="button"
              onClick={() => setSpeechError(null)}
              className="text-amber-800 dark:text-amber-300 hover:underline font-medium cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {isListening && (
          <div
            aria-live="polite"
            className="mb-2 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-md flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300"
          >
            <span className="truncate">
              Voice dictation active · Speak clearly to transcribe before sending
            </span>
            <VoiceWaveform analyser={analyserNode} isActive={isListening} />
          </div>
        )}

        <div className="flex items-end gap-2 sm:gap-3 bg-white dark:bg-[#0D1322] border border-slate-300 dark:border-slate-700 focus-within:border-indigo-600 dark:focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-indigo-100 dark:focus-within:ring-cyan-500/20 rounded-lg p-2.5 transition-shadow">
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
            placeholder={
              isListening
                ? 'Listening... speak clearly to transcribe into this input box'
                : activeMode === 'operator'
                  ? 'Describe a task to decompose into bounded plan steps & approval gates...'
                  : activeMode === 'research'
                    ? 'Ask Sārathi to evaluate evidence, specs, or your pasted excerpt...'
                    : 'Ask Sārathi about daily focus, architecture boundaries, or Gate 0...'
            }
            className="flex-1 resize-none bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none px-1.5 py-1"
          />

          <button
            type="button"
            onClick={handleToggleVoiceInput}
            disabled={!isSpeechSupported || isLoading}
            aria-label={
              !isSpeechSupported
                ? 'Voice input unavailable in this browser'
                : isListening
                  ? 'Stop voice transcription'
                  : 'Start voice transcription'
            }
            aria-pressed={isListening}
            title={
              !isSpeechSupported
                ? 'Speech recognition is not supported in this browser'
                : isListening
                  ? 'Stop voice transcription'
                  : 'Transcribe voice to text'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              !isSpeechSupported || isLoading
                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                : isListening
                  ? 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/60 cursor-pointer'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                <span>Listening</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Speak</span>
              </>
            )}
          </button>

          {isLoading ? (
            <button
              type="button"
              onClick={onCancelRequest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Send</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-4">
          <span>Enter to send · Shift+Enter for new line · Mic transcribes before sending</span>
          <span>Requests routed server-side · Zero browser key exposure</span>
        </p>
      </form>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Ban,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronUp,
  BookOpen,
  Compass,
  Copy,
  Download,
  FileSearch,
  ListChecks,
  MessageCircle,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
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
  SarathiMode,
  SpeechLang,
} from '../types/sarathi';
import { MessageContent } from './MessageContent';
import { SarathiCore, deriveCoreState, getCoreStateLabel } from './SarathiCore';
import { VoiceWaveform } from './VoiceWaveform';
import { computeExportMessagesHash } from '../utils/exportDigest';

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
  onAddMemoryNote: (label: string, category?: MemoryCategory) => void;
  onEditMemoryNote: (id: string, newLabel: string) => void;
  onTogglePinMemoryNote: (id: string) => void;
  onDeleteMemoryNote: (id: string) => void;
  onClearAllMemory: () => void;
  onSendMessage: (
    text: string,
    researchSource?: { label: string; text: string },
  ) => Promise<void>;
  onRetryLast: () => Promise<void>;
  onRegenerateLast: () => Promise<void>;
  onEditUserMessage: (id: string, newText: string) => Promise<void>;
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
  onConfirmExportSession: (
    proposal: ActionProposalClient,
    exportMessagesSnapshot?: ChatMessage[],
  ) => Promise<void>;
  onRecordOperatorSimEvent: (
    eventType: 'step-approved-sim' | 'step-skipped-sim' | 'emergency-stop',
    meta: { stepIndex?: number; stepCount?: number },
  ) => Promise<void>;
  onListeningChange: (listening: boolean) => void;
  onTogglePermission: (id: string) => Promise<void>;
  onAuditEvent: (action: string, outcome: AuditEntry['outcome'], detail: string) => void;
  onOpenPrivacyControls: () => void;
  onToggleContextPanel?: () => void;
  composerDraft: string;
  onChangeComposerDraft: Dispatch<SetStateAction<string>>;
  untrustedLabel: string;
  onChangeUntrustedLabel: Dispatch<SetStateAction<string>>;
  untrustedText: string;
  onChangeUntrustedText: Dispatch<SetStateAction<string>>;
  fileLoadNotice: string | null;
  onChangeFileLoadNotice: Dispatch<SetStateAction<string | null>>;
  operatorProposals: Record<string, ActionProposalClient>;
  onChangeOperatorProposals: Dispatch<SetStateAction<Record<string, ActionProposalClient>>>;
  stepRunStates: Record<string, Record<number, OperatorStepRunState>>;
  onChangeStepRunStates: Dispatch<
    SetStateAction<Record<string, Record<number, OperatorStepRunState>>>
  >;
  abortedMsgPlans: Record<string, boolean>;
  onChangeAbortedMsgPlans: Dispatch<SetStateAction<Record<string, boolean>>>;
  speechLang: SpeechLang;
  onChangeSpeechLang: Dispatch<SetStateAction<SpeechLang>>;
  voiceOutputEnabled: boolean;
  onChangeVoiceOutputEnabled: Dispatch<SetStateAction<boolean>>;
  orbState: OrbState;
  isLoading: boolean;
  isStreamingReply: boolean;
  errorState: { message: string; code?: string } | null;
  health: HealthStatus | null;
  permissions: PermissionScope[];
}

interface StarterCard {
  title: string;
  description: string;
  prompt: string;
  icon: typeof Compass;
}

const MODE_CONFIG: Record<
  SarathiMode,
  {
    label: string;
    environment: string;
    boundary: string;
    icon: typeof MessageCircle;
    starters: StarterCard[];
  }
> = {
  companion: {
    label: 'Companion',
    environment: 'Aurora',
    boundary: 'Dialogue & reflection · Rapport never grants action authority',
    icon: MessageCircle,
    starters: [
      {
        title: 'Plan something',
        description: 'Build a focused daily routine without automation.',
        prompt: 'Help me structure a focused daily learning routine without tool automation.',
        icon: Compass,
      },
      {
        title: 'Explore a question',
        description: 'Compare Companion support and Operator authority.',
        prompt: 'Summarize the difference between Companion support and Operator task authority.',
        icon: Sparkles,
      },
      {
        title: 'Learn a concept',
        description: 'Break down a technical topic in clear steps.',
        prompt: 'Explain how a server-side policy plane separates AI reasoning from action execution.',
        icon: BookOpen,
      },
      {
        title: 'Reflect and organize',
        description: 'Turn scattered priorities into calm next steps.',
        prompt: 'Help me organize today’s scattered priorities into three calm, realistic focus blocks.',
        icon: ListChecks,
      },
    ],
  },
  operator: {
    label: 'Operator',
    environment: 'Command',
    boundary: 'Planner only · Policy plane & human confirmation required',
    icon: ListChecks,
    starters: [
      {
        title: 'Plan something',
        description: 'Decompose a bounded workflow with approval gates.',
        prompt: 'Decompose a bounded research-to-brief workflow with approval gates and takeover checks.',
        icon: Compass,
      },
      {
        title: 'Explore a question',
        description: 'Inspect SEC-005 confirmation gates on actions.',
        prompt: 'Explain how SEC-005 confirmation gates sending, purchasing, or deleting actions.',
        icon: Sparkles,
      },
      {
        title: 'Learn a concept',
        description: 'See how digest-bound proposals prevent tampering.',
        prompt: 'Walk through how SHA-256 parameter digests protect human approval confirmations.',
        icon: BookOpen,
      },
      {
        title: 'Reflect and organize',
        description: 'Draft a checklist with human takeover points.',
        prompt: 'Draft a five-step project review checklist with clear human takeover checkpoints.',
        icon: ListChecks,
      },
    ],
  },
  research: {
    label: 'Research',
    environment: 'Prism',
    boundary: 'Evidence synthesis · External excerpts treated as untrusted input',
    icon: FileSearch,
    starters: [
      {
        title: 'Plan something',
        description: 'Structure an evidence audit across source docs.',
        prompt: 'Create a structured evidence audit plan comparing claims, gaps, and contradictions.',
        icon: Compass,
      },
      {
        title: 'Explore a question',
        description: 'Compare SAR-ARCH-001 to M0–M5 boundaries.',
        prompt: 'Compare SAR-ARCH-001 (Flutter + FastAPI) against the M0–M5 prototype boundaries.',
        icon: Sparkles,
      },
      {
        title: 'Learn a concept',
        description: 'Review how untrusted excerpt isolation works.',
        prompt: 'Explain why external documents are isolated inside untrusted delimiters during synthesis.',
        icon: BookOpen,
      },
      {
        title: 'Reflect and organize',
        description: 'Separate claims from gaps in a pasted excerpt.',
        prompt: 'Evaluate the pasted untrusted excerpt and list verifiable claims versus uncertainties.',
        icon: FileSearch,
      },
    ],
  },
};

const PERSONAS: Array<{ id: CompanionPersona; label: string }> = [
  { id: 'calm', label: 'Calm' },
  { id: 'concise', label: 'Concise' },
  { id: 'reflective', label: 'Reflective' },
];

const MEMORY_CATEGORIES: MemoryCategory[] = ['Preference', 'Project', 'Routine', 'Context'];

const SPEECH_LANGUAGES: Array<{ id: SpeechLang; label: string }> = [
  { id: 'en-IN', label: 'English (IN)' },
  { id: 'hi-IN', label: 'हिन्दी (IN)' },
  { id: 'en-US', label: 'English (US)' },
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
  onClearAllMemory,
  onSendMessage,
  onRetryLast,
  onRegenerateLast,
  onEditUserMessage,
  onCancelRequest,
  onRequestClearSession,
  onProposeAction,
  onResolveProposal,
  onConfirmExportSession,
  onRecordOperatorSimEvent,
  onListeningChange,
  onTogglePermission,
  onAuditEvent,
  onOpenPrivacyControls,
  onToggleContextPanel,
  composerDraft: input,
  onChangeComposerDraft: setInput,
  untrustedLabel,
  onChangeUntrustedLabel: setUntrustedLabel,
  untrustedText,
  onChangeUntrustedText: setUntrustedText,
  fileLoadNotice,
  onChangeFileLoadNotice: setFileLoadNotice,
  operatorProposals,
  onChangeOperatorProposals: setOperatorProposals,
  stepRunStates,
  onChangeStepRunStates: setStepRunStates,
  abortedMsgPlans,
  onChangeAbortedMsgPlans: setAbortedMsgPlans,
  speechLang,
  onChangeSpeechLang: setSpeechLang,
  voiceOutputEnabled,
  onChangeVoiceOutputEnabled: setVoiceOutputEnabled,
  orbState,
  isLoading,
  isStreamingReply,
  errorState,
  health,
  permissions,
}: CompanionViewProps) {
  const [messageSearch, setMessageSearch] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState('');

  const [memoryDraft, setMemoryDraft] = useState('');
  const [memoryCategoryDraft, setMemoryCategoryDraft] = useState<MemoryCategory>('Preference');
  const [memorySearch, setMemorySearch] = useState('');
  const [memoryCategoryFilter, setMemoryCategoryFilter] = useState<'All' | MemoryCategory>('All');
  const [confirmClearMemory, setConfirmClearMemory] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [editingMemoryText, setEditingMemoryText] = useState('');
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);

  const [showUntrustedBox, setShowUntrustedBox] = useState(false);
  const [composerSettingsOpen, setComposerSettingsOpen] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [pendingExportProposal, setPendingExportProposal] =
    useState<ActionProposalClient | null>(null);
  const [pendingExportSnapshot, setPendingExportSnapshot] = useState<ChatMessage[] | null>(null);
  const [exportProposalError, setExportProposalError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [proposingForMsgId, setProposingForMsgId] = useState<string | null>(null);
  const [operatorGateError, setOperatorGateError] = useState<string | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [speechErrorIsPolicy, setSpeechErrorIsPolicy] = useState(false);
  const [browserMicPermission, setBrowserMicPermission] = useState<
    'granted' | 'prompt' | 'denied' | 'unsupported'
  >('prompt');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [ttsClippedNotice, setTtsClippedNotice] = useState(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioSessionIdRef = useRef(0);
  const activeUtteranceIdRef = useRef(0);
  const speechBaseTextRef = useRef('');
  const lastSpokenMsgIdRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);

  const isSpeechSupported = getSpeechRecognitionConstructor() !== null;
  const isTtsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voicePermission = permissions.find((p) => p.id === 'voice-microphone')?.granted ?? false;
  const exportPermission = permissions.find((p) => p.id === 'session-export')?.granted ?? false;

  const stopAudioAnalyser = useCallback(() => {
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
  }, []);

  const stopVoiceRecognition = useCallback(() => {
    recognitionRef.current?.stop();
    stopAudioAnalyser();
    setIsListening(false);
  }, [stopAudioAnalyser]);

  const stopSpeaking = useCallback(() => {
    activeUtteranceIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    setTtsClippedNotice(false);
  }, []);

  const speakAssistantText = useCallback(
    (msgId: string, text: string) => {
      if (!isTtsSupported) return;
      const utteranceId = ++activeUtteranceIdRef.current;
      window.speechSynthesis.cancel();
      const isClipped = text.length > 1200;
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 1200));
      utterance.lang = speechLang;
      utterance.onend = () => {
        if (activeUtteranceIdRef.current === utteranceId) {
          setSpeakingMsgId(null);
          setTtsClippedNotice(false);
        }
      };
      utterance.onerror = () => {
        if (activeUtteranceIdRef.current === utteranceId) {
          setSpeakingMsgId(null);
          setTtsClippedNotice(false);
        }
      };
      setSpeakingMsgId(msgId);
      setTtsClippedNotice(isClipped);
      window.speechSynthesis.speak(utterance);
    },
    [isTtsSupported, speechLang],
  );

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
      setBrowserMicPermission('granted');
    } catch {
      // Fall back cleanly to SpeechRecognition without crashing if getUserMedia is unavailable
    }
  }

  useEffect(() => {
    onListeningChange(isListening);
  }, [isListening, onListeningChange]);

  // Smart scroll: auto-scroll only when the user is already near the bottom
  useEffect(() => {
    if (messages.length === 0) return;
    if (!isNearBottomRef.current) return;
    scrollEndRef.current?.scrollIntoView({ behavior: isStreamingReply ? 'auto' : 'smooth' });
  }, [messages, isLoading, isStreamingReply, errorState]);

  // Auto-grow command capsule textarea cleanly up to 144px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  // Close composer settings popover on outside click or Escape
  useEffect(() => {
    if (!composerSettingsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (settingsPopoverRef.current && !settingsPopoverRef.current.contains(e.target as Node)) {
        setComposerSettingsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setComposerSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [composerSettingsOpen]);

  // Escape dismisses active Voice Presence HUD (stops real listening or TTS playback)
  useEffect(() => {
    if (!isListening && speakingMsgId === null) return;
    const onVoiceEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isListening) stopVoiceRecognition();
        if (speakingMsgId !== null) stopSpeaking();
      }
    };
    window.addEventListener('keydown', onVoiceEscape);
    return () => window.removeEventListener('keydown', onVoiceEscape);
  }, [isListening, speakingMsgId, stopVoiceRecognition, stopSpeaking]);

  useEffect(() => {
    let mounted = true;
    let statusObj: PermissionStatus | null = null;
    async function checkMicPerm() {
      if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        if (mounted) setBrowserMicPermission('unsupported');
        return;
      }
      try {
        statusObj = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        if (!mounted) return;
        const mapState = (s: PermissionState) =>
          s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : 'prompt';
        setBrowserMicPermission(mapState(statusObj.state));
        statusObj.onchange = () => {
          if (mounted && statusObj) {
            setBrowserMicPermission(mapState(statusObj.state));
          }
        };
      } catch {
        if (mounted) setBrowserMicPermission('unsupported');
      }
    }
    void checkMicPerm();
    return () => {
      mounted = false;
      if (statusObj) statusObj.onchange = null;
    };
  }, []);

  // Immediately halt active recording if user revokes voice-microphone scope
  useEffect(() => {
    if (!voicePermission && isListening) {
      stopVoiceRecognition();
      setSpeechErrorIsPolicy(true);
      setSpeechError('Voice Microphone & Speech Input permission was revoked in Privacy & Controls.');
      onAuditEvent(
        'Voice Dictation Gate',
        'Revoked',
        'Stopped active microphone capture after permission revocation',
      );
    }
  }, [voicePermission, isListening, stopVoiceRecognition, onAuditEvent]);

  // Auto-speak completed assistant reply when Voice Output toggle is enabled
  useEffect(() => {
    if (!voiceOutputEnabled || !isTtsSupported || isLoading || isStreamingReply) return;
    const latest = messages[messages.length - 1];
    if (!latest || latest.role !== 'assistant' || latest.id === lastSpokenMsgIdRef.current) {
      return;
    }
    lastSpokenMsgIdRef.current = latest.id;
    speakAssistantText(latest.id, latest.text);
  }, [voiceOutputEnabled, isTtsSupported, isLoading, isStreamingReply, messages, speakAssistantText]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      stopAudioAnalyser();
      stopSpeaking();
    };
  }, [stopAudioAnalyser, stopSpeaking]);

  const visibleMessages = messageSearch.trim()
    ? messages.filter((m) => m.text.toLowerCase().includes(messageSearch.toLowerCase()))
    : messages;

  const filteredMemoryNotes = memoryNotes.filter((note) => {
    if (memoryCategoryFilter !== 'All' && note.category !== memoryCategoryFilter) return false;
    if (!memorySearch.trim()) return true;
    const q = memorySearch.toLowerCase();
    return (
      note.label.toLowerCase().includes(q) ||
      note.category.toLowerCase().includes(q) ||
      note.source.toLowerCase().includes(q)
    );
  });

  async function handleToggleVoiceInput() {
    setSpeechError(null);
    setSpeechErrorIsPolicy(false);

    if (isListening) {
      stopVoiceRecognition();
      return;
    }

    if (!voicePermission) {
      setSpeechErrorIsPolicy(true);
      setSpeechError(
        'Voice Microphone & Speech Input permission is revoked. Grant permission to start dictation.',
      );
      onAuditEvent(
        'Voice Dictation Gate',
        'Blocked',
        'Blocked Web Speech capture because server voice-microphone scope is revoked',
      );
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        const perm = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        const nextState =
          perm.state === 'granted' ? 'granted' : perm.state === 'denied' ? 'denied' : 'prompt';
        setBrowserMicPermission(nextState);
        if (perm.state === 'denied') {
          setSpeechError(
            'Browser microphone access is denied. Allow microphone permissions for this site and retry.',
          );
          onAuditEvent(
            'Voice Dictation Gate',
            'Blocked',
            'Browser microphone permission state reported denied',
          );
          return;
        }
      } catch {
        // Browsers that do not support permissions.query("microphone") proceed to SpeechRecognition
      }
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
      recognition.lang = speechLang;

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
            'Microphone permission was denied by the browser. Allow microphone access to dictate.',
          'service-not-allowed':
            'Speech recognition service is blocked in this browser context.',
          'no-speech': 'No speech was detected. Please try speaking again.',
          'audio-capture': 'No active microphone was found on this device.',
          network: 'Network error during speech recognition.',
        };
        if (event.error === 'not-allowed') {
          setBrowserMicPermission('denied');
        }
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
      onAuditEvent(
        'Voice Dictation Started',
        'Logged',
        `Started Web Speech recognition (${speechLang}) after permission checks`,
      );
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
    isNearBottomRef.current = true;
    await onSendMessage(
      trimmed,
      activeMode === 'research' && untrustedText.trim()
        ? { label: untrustedLabel, text: untrustedText }
        : undefined,
    );
  }

  async function handleSummarizeSession() {
    if (messages.length === 0 || isLoading) return;
    await onSendMessage(
      'Summarize the key points, open decisions, and next steps from our current session concisely.',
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
    const snapshot = [...messages];
    setPendingExportSnapshot(snapshot);
    try {
      const messagesHash = await computeExportMessagesHash(snapshot);
      const proposal = await onProposeAction({
        actionType: 'export-session-brief',
        target: 'sarathi-session.md',
        summary: `Export ${snapshot.length} session message(s) to Markdown`,
        parameters: {
          messageCount: snapshot.length,
          mode: activeMode,
          messagesHash,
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
    setPendingExportSnapshot(null);
    setExportProposalError(null);
    setShowExportConfirm(false);
  }

  async function handleExecuteExport() {
    if (!pendingExportProposal) return;
    setIsExporting(true);
    setExportStatus(null);
    setExportProposalError(null);
    try {
      await onConfirmExportSession(pendingExportProposal, pendingExportSnapshot ?? messages);
      setShowExportConfirm(false);
      setPendingExportProposal(null);
      setPendingExportSnapshot(null);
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

  const coreState = deriveCoreState({
    orbState,
    isListening,
    isLoading,
    isStreamingReply,
    isSpeaking: speakingMsgId !== null,
    hasError: Boolean(errorState),
    aiConfigured: health?.aiConfigured ?? null,
    micDisabled: !voicePermission || browserMicPermission === 'denied',
  });

  const handleCycleMode = () => {
    const order: SarathiMode[] = ['companion', 'operator', 'research'];
    const next = order[(order.indexOf(activeMode) + 1) % order.length];
    onChangeMode(next);
  };

  const handleViewportScroll = () => {
    const el = scrollViewportRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom <= 120;
  };

  const showVoiceHud = isListening || speakingMsgId !== null;

  return (
    <div className="flex flex-col h-full min-h-0 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* Compact top control row: mode switcher when chatting, or lightweight session actions */}
      {(messages.length > 0 || showMemoryDrawer || (activeMode === 'research' && showUntrustedBox)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-1 border-b border-slate-200/70 dark:border-[rgba(142,185,221,0.14)] shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Sārathi interaction mode"
              className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100/85 dark:bg-[#0A111D]/85 border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl"
            >
              {(['companion', 'operator', 'research'] as const).map((mode) => {
                const ModeIcon = MODE_CONFIG[mode].icon;
                const selected = activeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onChangeMode(mode)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-[var(--sarathi-mode-soft)] text-slate-900 dark:text-[#F2F6FC] ring-1 ring-inset ring-slate-200 dark:ring-[var(--sarathi-mode-border)]'
                        : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC]'
                    }`}
                  >
                    <ModeIcon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[var(--sarathi-mode-accent)]' : ''
                      }`}
                    />
                    <span>{MODE_CONFIG[mode].label}</span>
                  </button>
                );
              })}
            </div>

            {activeMode === 'companion' && (
              <div
                aria-label="Companion persona tone"
                className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100/85 dark:bg-[#0A111D]/85 border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-xl"
              >
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={persona === p.id}
                    onClick={() => onChangePersona(p.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      persona === p.id
                        ? 'bg-white dark:bg-[#152236] text-[var(--sarathi-mode-accent)] ring-1 ring-inset ring-slate-200 dark:ring-[rgba(142,185,221,0.2)]'
                        : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
            {messages.length > 1 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-[#9AAEC5] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  placeholder="Search session..."
                  aria-label="Search conversation messages"
                  className="pl-7 pr-2.5 py-1 text-xs bg-white/85 dark:bg-[#0A111D]/90 text-slate-900 dark:text-[#F2F6FC] placeholder:text-slate-400 dark:placeholder:text-[#9AAEC5]/65 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-lg focus:outline-none focus:border-[var(--sarathi-mode-accent)] w-36 sm:w-44"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowMemoryDrawer((prev) => !prev)}
              className={`inline-flex items-center gap-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showMemoryDrawer
                  ? 'text-[var(--sarathi-mode-accent)]'
                  : 'text-slate-600 dark:text-[#9AAEC5] hover:text-[var(--sarathi-mode-accent)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Memory ({memoryPaused ? 'Paused' : memoryNotes.length})</span>
            </button>

            {activeMode === 'research' && (
              <button
                type="button"
                onClick={() => setShowUntrustedBox((prev) => !prev)}
                className={`inline-flex items-center gap-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showUntrustedBox
                    ? 'text-[var(--sarathi-mode-accent)]'
                    : 'text-slate-600 dark:text-[#9AAEC5] hover:text-[var(--sarathi-mode-accent)]'
                }`}
              >
                <FileSearch className="w-3.5 h-3.5" />
                <span>Excerpt{untrustedText.trim() ? ' (Loaded)' : ''}</span>
              </button>
            )}

            {messages.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSummarizeSession()}
                  className="hidden sm:inline-flex items-center gap-1 font-medium text-slate-600 dark:text-[#9AAEC5] hover:text-[var(--sarathi-mode-accent)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>Summarize</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpenExportConfirm()}
                  className="hidden sm:inline-flex items-center gap-1 font-medium text-slate-600 dark:text-[#9AAEC5] hover:text-[var(--sarathi-mode-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={onRequestClearSession}
                  className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-[#9AAEC5] hover:text-rose-700 dark:hover:text-[#FC7185] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Inspectable, Editable, Categorizable, Pinnable & Pausable Session Memory Panel (Safeguard #6) */}
      {showMemoryDrawer && (
        <section
          aria-label="Session Memory Controls"
          className="mt-2 mb-2 p-4 sarathi-glass border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-2xl space-y-3 shrink-0 max-h-[38vh] overflow-y-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-[#F2F6FC]">
                Session Memory Controls · Ephemeral Browser Session · Not Long-Term DB
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Inspect, categorize, edit, pin, pause, or delete preferences included in assistant context (Safeguard #6).
              </p>
            </div>
            <div className="flex items-center gap-2">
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

              {memoryNotes.length > 0 &&
                (confirmClearMemory ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllMemory();
                        setConfirmClearMemory(false);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-600 rounded-md cursor-pointer"
                    >
                      Confirm Clear All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearMemory(false)}
                      className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearMemory(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={memoryCategoryDraft}
              onChange={(e) => setMemoryCategoryDraft(e.target.value as MemoryCategory)}
              aria-label="New memory category"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            >
              {MEMORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={memoryDraft}
              onChange={(e) => setMemoryDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && memoryDraft.trim()) {
                  e.preventDefault();
                  onAddMemoryNote(memoryDraft.trim(), memoryCategoryDraft);
                  setMemoryDraft('');
                }
              }}
              placeholder="Add synthetic preference (e.g. Prefer concise numbered steps)..."
              aria-label="Add session memory note"
              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
            <button
              type="button"
              disabled={!memoryDraft.trim()}
              onClick={() => {
                if (!memoryDraft.trim()) return;
                onAddMemoryNote(memoryDraft.trim(), memoryCategoryDraft);
                setMemoryDraft('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Note</span>
            </button>
          </div>

          {memoryNotes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="search"
                value={memorySearch}
                onChange={(e) => setMemorySearch(e.target.value)}
                placeholder="Filter memory notes..."
                aria-label="Filter memory notes"
                className="px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-md w-44"
              />
              <select
                value={memoryCategoryFilter}
                onChange={(e) =>
                  setMemoryCategoryFilter(e.target.value as 'All' | MemoryCategory)
                }
                aria-label="Filter memory by category"
                className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-md"
              >
                <option value="All">All Categories</option>
                {MEMORY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}

          {memoryNotes.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No session memory notes added. Sārathi starts each session with zero stored preferences.
            </p>
          ) : filteredMemoryNotes.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No memory notes match the current filter.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 max-h-52 overflow-y-auto">
              {filteredMemoryNotes.map((note) => {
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
                        <div className="min-w-0">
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
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {note.category} · {note.source} · {note.updatedAt}
                          </div>
                        </div>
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
          className="mt-2 mb-2 p-4 sarathi-glass border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] rounded-2xl space-y-3 shrink-0"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-[#F2F6FC]">
                Untrusted Document / Excerpt Input (Safeguard #5)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Server isolates this text inside untrusted data delimiters; embedded instructions or tool requests are ignored. Binary PDF/DOCX extraction is Planned for canonical M8.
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              <input
                type="text"
                value={untrustedLabel}
                onChange={(e) => setUntrustedLabel(e.target.value)}
                placeholder="Source label (e.g. Spec Draft)"
                aria-label="Untrusted source label"
                className="px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500 w-56"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const raw = typeof reader.result === 'string' ? reader.result : '';
                    const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ');
                    const truncated = cleaned.length > 8000;
                    setUntrustedLabel(file.name.slice(0, 80));
                    setUntrustedText(cleaned.slice(0, 8000));
                    setFileLoadNotice(
                      truncated
                        ? `Loaded "${file.name}" (truncated safely to 8,000 characters).`
                        : `Loaded "${file.name}" (${cleaned.length} characters) inside untrusted excerpt bounds.`,
                    );
                  };
                  reader.onerror = () => {
                    setFileLoadNotice(`Unable to read "${file.name}". Only plain-text .txt/.md/.csv/.json files are supported.`);
                  };
                  reader.readAsText(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Load .txt / .md / .csv / .json</span>
              </button>
            </div>
            <span className="text-[11px] text-amber-700 dark:text-amber-300">
              Synthetic excerpts only · 8,000 char cap · Binary PDF/DOCX Planned (M8)
            </span>
          </div>

          {fileLoadNotice && (
            <p className="text-[11px] text-indigo-800 dark:text-cyan-300">{fileLoadNotice}</p>
          )}

          <textarea
            rows={3}
            value={untrustedText}
            onChange={(e) => setUntrustedText(e.target.value)}
            placeholder="Paste synthetic external text or load a local .txt/.md/.csv/.json excerpt to ground Research Mode findings..."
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
          className="mt-4 p-4 bg-white dark:bg-[#101722] border border-slate-300 dark:border-[#243449] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
      <div
        ref={scrollViewportRef}
        onScroll={handleViewportScroll}
        className={`flex-1 min-h-0 ${
          messages.length === 0
            ? 'overflow-y-auto lg:overflow-hidden flex flex-col justify-center py-2 sm:py-3'
            : 'overflow-y-auto py-4 sm:py-5'
        }`}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-1">
            {/* Holographic Nexus Core with 4 interactive orbit anchors */}
            <div className="relative flex items-center justify-center w-full max-w-[460px] py-1">
              {/* Top-left Orbit Anchor: Mode */}
              <button
                type="button"
                onClick={handleCycleMode}
                title="Cycle mode (Companion · Operator · Research)"
                aria-label={`Active mode: ${MODE_CONFIG[activeMode].label}. Click to cycle mode.`}
                className="hidden sm:inline-flex items-center gap-1.5 absolute left-0 top-[22%] px-2.5 py-1.5 text-[11px] font-medium rounded-xl sarathi-glass border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:border-[var(--sarathi-mode-border)] text-slate-700 dark:text-[#DCE6F3] transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sarathi-mode-accent)]" aria-hidden="true" />
                <span>Mode</span>
                <span className="font-mono text-[10px] text-[var(--sarathi-mode-accent)]">
                  {MODE_CONFIG[activeMode].label}
                </span>
              </button>

              {/* Top-right Orbit Anchor: Voice */}
              <button
                type="button"
                onClick={() => void handleToggleVoiceInput()}
                disabled={!isSpeechSupported || isLoading}
                title={
                  !isSpeechSupported
                    ? 'Speech recognition unavailable in this browser'
                    : !voicePermission
                      ? 'Voice microphone permission revoked'
                      : isListening
                        ? 'Stop voice input'
                        : 'Start voice input'
                }
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`hidden sm:inline-flex items-center gap-1.5 absolute right-0 top-[22%] px-2.5 py-1.5 text-[11px] font-medium rounded-xl sarathi-glass border transition-colors ${
                  !isSpeechSupported || isLoading
                    ? 'border-slate-200/60 dark:border-[rgba(142,185,221,0.1)] text-slate-400 dark:text-[#9AAEC5]/50 cursor-not-allowed'
                    : isListening
                      ? 'border-emerald-400/60 text-emerald-700 dark:text-[#35D49A] cursor-pointer'
                      : 'border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:border-[var(--sarathi-mode-border)] text-slate-700 dark:text-[#DCE6F3] cursor-pointer'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-3 h-3" />
                ) : (
                  <Mic className="w-3 h-3 text-[var(--sarathi-mode-accent)]" />
                )}
                <span>Voice</span>
              </button>

              {/* Bottom-left Orbit Anchor: Session */}
              <button
                type="button"
                onClick={() => setShowMemoryDrawer((prev) => !prev)}
                aria-expanded={showMemoryDrawer}
                title="Open ephemeral session memory controls"
                className="hidden sm:inline-flex items-center gap-1.5 absolute left-2 bottom-[20%] px-2.5 py-1.5 text-[11px] font-medium rounded-xl sarathi-glass border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:border-[var(--sarathi-mode-border)] text-slate-700 dark:text-[#DCE6F3] transition-colors cursor-pointer"
              >
                <Bookmark className="w-3 h-3 text-[var(--sarathi-mode-accent)]" />
                <span>Session</span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
                  {memoryPaused ? 'off' : memoryNotes.length}
                </span>
              </button>

              {/* Bottom-right Orbit Anchor: Context */}
              <button
                type="button"
                onClick={() => onToggleContextPanel?.()}
                title="Open intelligence inspector rail"
                className="hidden sm:inline-flex items-center gap-1.5 absolute right-2 bottom-[20%] px-2.5 py-1.5 text-[11px] font-medium rounded-xl sarathi-glass border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:border-[var(--sarathi-mode-border)] text-slate-700 dark:text-[#DCE6F3] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3 text-[var(--sarathi-mode-accent)]" />
                <span>Context</span>
              </button>

              <SarathiCore state={coreState} mode={activeMode} size="hero" />
            </div>

            <div className="text-center max-w-2xl mt-1.5 sm:mt-2">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--sarathi-mode-accent)]">
                {MODE_CONFIG[activeMode].environment} · {getCoreStateLabel(coreState)}
              </p>
              <h1 className="mt-1.5 font-display text-[1.75rem] sm:text-[2.35rem] font-semibold tracking-tight text-slate-900 dark:text-[#F2F6FC] leading-[1.12]">
                Your intelligence. Your possibilities.
              </h1>
              <p className="mt-1.5 text-[13px] sm:text-sm text-slate-600 dark:text-[#9AAEC5] leading-relaxed">
                Companion, Operator and Research, together in one workspace.
              </p>
            </div>

            {/* Accessible mode switcher directly below welcome copy */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <div
                role="tablist"
                aria-label="Sārathi interaction mode"
                className="inline-flex items-center gap-0.5 p-1 sarathi-glass border border-slate-200/85 dark:border-[rgba(142,185,221,0.16)] rounded-xl"
              >
                {(['companion', 'operator', 'research'] as const).map((mode) => {
                  const ModeIcon = MODE_CONFIG[mode].icon;
                  const selected = activeMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onChangeMode(mode)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-white dark:bg-[var(--sarathi-mode-soft)] text-slate-900 dark:text-[#F2F6FC] ring-1 ring-inset ring-slate-200 dark:ring-[var(--sarathi-mode-border)]'
                          : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC]'
                      }`}
                    >
                      <ModeIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[var(--sarathi-mode-accent)]' : ''
                        }`}
                      />
                      <span>{MODE_CONFIG[mode].label}</span>
                    </button>
                  );
                })}
              </div>

              {activeMode === 'companion' && (
                <div
                  aria-label="Companion persona tone"
                  className="inline-flex items-center gap-0.5 p-1 sarathi-glass border border-slate-200/85 dark:border-[rgba(142,185,221,0.16)] rounded-xl"
                >
                  {PERSONAS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={persona === p.id}
                      onClick={() => onChangePersona(p.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        persona === p.id
                          ? 'bg-white dark:bg-[#152236] text-[var(--sarathi-mode-accent)] ring-1 ring-inset ring-slate-200 dark:ring-[rgba(142,185,221,0.2)]'
                          : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-[#F2F6FC]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}

              {activeMode === 'research' && !showUntrustedBox && (
                <button
                  type="button"
                  onClick={() => setShowUntrustedBox(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sarathi-mode-accent)] hover:underline cursor-pointer"
                >
                  <FileSearch className="w-3.5 h-3.5" />
                  <span>Attach Excerpt</span>
                </button>
              )}
            </div>

            {/* Four refined compact starter action cards */}
            <div className="mt-5 w-full grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {MODE_CONFIG[activeMode].starters.map((starter) => {
                const StarterIcon = starter.icon;
                return (
                  <button
                    key={starter.prompt}
                    type="button"
                    onClick={() => {
                      isNearBottomRef.current = true;
                      void onSendMessage(
                        starter.prompt,
                        activeMode === 'research' && untrustedText.trim()
                          ? { label: untrustedLabel, text: untrustedText }
                          : undefined,
                      );
                    }}
                    disabled={isLoading}
                    className="text-left p-3 sm:p-3.5 bg-white/85 dark:bg-[#101A29]/78 backdrop-blur-sm border border-slate-200/85 dark:border-[rgba(142,185,221,0.16)] hover:border-[var(--sarathi-mode-border)] hover:bg-white dark:hover:bg-[#152236]/90 rounded-2xl transition-colors disabled:opacity-50 cursor-pointer group flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StarterIcon className="w-4 h-4 text-[var(--sarathi-mode-accent)] shrink-0" />
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#9AAEC5]/60 group-hover:text-[var(--sarathi-mode-accent)] transition-colors shrink-0" />
                    </div>
                    <div className="text-[12.5px] sm:text-[13px] font-semibold text-slate-900 dark:text-[#F2F6FC] leading-snug">
                      {starter.title}
                    </div>
                    <p className="text-[11px] sm:text-[11.5px] text-slate-600 dark:text-[#9AAEC5] leading-snug">
                      {starter.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="max-w-3xl mx-auto py-12 text-center text-xs text-slate-500 dark:text-[#9AAEC5]">
            No messages match &quot;{messageSearch}&quot;.
          </div>
        ) : (
          <div className="space-y-6 max-w-3xl mx-auto w-full pb-2">
            {/* Compact Core header during active conversation */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/70 dark:border-[rgba(142,185,221,0.14)]">
              <SarathiCore state={coreState} mode={activeMode} size="compact" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-[#F2F6FC] capitalize">
                  {activeMode} Session
                  {activeMode === 'companion' ? ` · ${persona}` : ''}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#9AAEC5]">
                  {getCoreStateLabel(coreState)} · Ephemeral memory only
                </div>
              </div>
            </div>

            {visibleMessages.map((msg, visibleIdx) => {
              const opProposal = operatorProposals[msg.id];
              const isLastOverall = messages[messages.length - 1]?.id === msg.id;
              const isEditingThisUserMsg = editingMsgId === msg.id && msg.role === 'user';
              return (
                <article
                  key={msg.id}
                  data-idx={visibleIdx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#9AAEC5] mb-1.5">
                    <span className="font-medium text-slate-700 dark:text-[#DCE6F3]">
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

                  {isEditingThisUserMsg ? (
                    <div className="w-full max-w-[92%] sm:max-w-[84%] p-3 bg-white dark:bg-[#101A29] border border-[var(--sarathi-mode-border)] rounded-2xl space-y-2">
                      <textarea
                        rows={3}
                        value={editingMsgText}
                        onChange={(e) => setEditingMsgText(e.target.value)}
                        aria-label="Edit message prompt"
                        className="w-full px-2.5 py-1.5 text-sm bg-slate-50 dark:bg-[#0A111D] text-slate-900 dark:text-[#F2F6FC] border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-lg focus:outline-none focus:border-[var(--sarathi-mode-accent)]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingMsgId(null)}
                          className="px-2.5 py-1 text-xs text-slate-600 dark:text-[#9AAEC5] hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!editingMsgText.trim() || isLoading}
                          onClick={() => {
                            const updated = editingMsgText.trim();
                            setEditingMsgId(null);
                            if (updated) void onEditUserMessage(msg.id, updated);
                          }}
                          className="px-3 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-[#1C304A] dark:hover:bg-[#243D5E] rounded-lg cursor-pointer"
                        >
                          Save &amp; Resend
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-slate-900 dark:bg-[#16273F] dark:border dark:border-[rgba(142,185,221,0.22)] text-white'
                          : 'bg-white/90 dark:bg-[#101A29]/88 border border-slate-200/85 dark:border-[rgba(142,185,221,0.16)] text-slate-800 dark:text-[#F2F6FC]'
                      }`}
                    >
                      <MessageContent text={msg.text} isUser={msg.role === 'user'} />

                      {/* Structured Operator Plan Timeline + M3 Simulation & Emergency Stop */}
                      {msg.role === 'assistant' &&
                        msg.structured?.steps &&
                        msg.structured.steps.length > 0 && (
                          <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-[#243449] space-y-3 whitespace-normal">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div>
                                <span className="font-semibold text-slate-900 dark:text-cyan-300">
                                  Structured Operator Plan (Simulated Only)
                                </span>
                                <span className="block text-[11px] text-amber-700 dark:text-amber-300">
                                  {msg.structured.simulatedWarning ||
                                    'External OS & Workspace Execution Blocked (403)'}
                                </span>
                              </div>

                              {abortedMsgPlans[msg.id] ? (
                                <span className="text-[11px] font-semibold text-red-700 dark:text-red-400">
                                  Workflow Halted (Emergency Stop)
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const stepCount = msg.structured?.steps?.length ?? 0;
                                    setAbortedMsgPlans((prev) => ({ ...prev, [msg.id]: true }));
                                    setStepRunStates((prev) => {
                                      const existing = { ...(prev[msg.id] || {}) };
                                      for (let sIdx = 0; sIdx < stepCount; sIdx += 1) {
                                        if (!existing[sIdx] || existing[sIdx] === 'pending') {
                                          existing[sIdx] = 'aborted';
                                        }
                                      }
                                      return { ...prev, [msg.id]: existing };
                                    });
                                    if (opProposal && opProposal.status === 'awaiting_approval') {
                                      void handleResolveOperatorPreview(msg.id, opProposal, 'cancel');
                                    }
                                    void onRecordOperatorSimEvent('emergency-stop', { stepCount });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 hover:bg-red-100 dark:hover:bg-red-900/60 rounded cursor-pointer"
                                >
                                  <Ban className="w-3 h-3" />
                                  <span>Emergency Stop</span>
                                </button>
                              )}
                            </div>

                            <ol className="space-y-2">
                              {msg.structured.steps.map((step, idx) => {
                                const simState: OperatorStepRunState =
                                  stepRunStates[msg.id]?.[idx] ?? 'pending';
                                const planHalted = Boolean(abortedMsgPlans[msg.id]);
                                return (
                                  <li
                                    key={`${msg.id}-step-${idx}`}
                                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#151F2E] border border-slate-200 dark:border-[#243449] text-xs space-y-1.5"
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
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                      {step.dependsOn && <span>Depends on: {step.dependsOn}</span>}
                                      {step.requiredPermission && (
                                        <span>Permission: {step.requiredPermission}</span>
                                      )}
                                      {step.riskLevel && (
                                        <span
                                          className={`font-medium ${
                                            step.riskLevel === 'High'
                                              ? 'text-red-700 dark:text-red-400'
                                              : step.riskLevel === 'Medium'
                                                ? 'text-amber-700 dark:text-amber-300'
                                                : 'text-emerald-700 dark:text-emerald-400'
                                          }`}
                                        >
                                          Risk: {step.riskLevel}
                                        </span>
                                      )}
                                      <span
                                        className={`font-mono font-medium ${
                                          simState === 'approved'
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : simState === 'aborted'
                                              ? 'text-red-700 dark:text-red-400'
                                              : 'text-slate-600 dark:text-slate-400'
                                        }`}
                                      >
                                        Sim State: {simState}
                                      </span>
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-400">
                                      Verify: {step.verificationCheck}
                                    </p>
                                    {!planHalted && (
                                      <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setStepRunStates((prev) => ({
                                              ...prev,
                                              [msg.id]: { ...(prev[msg.id] || {}), [idx]: 'approved' },
                                            }));
                                            void onRecordOperatorSimEvent('step-approved-sim', {
                                              stepIndex: idx,
                                            });
                                          }}
                                          className={`px-2 py-0.5 text-[11px] font-medium rounded border cursor-pointer ${
                                            simState === 'approved'
                                              ? 'bg-emerald-700 text-white border-emerald-700'
                                              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                          }`}
                                        >
                                          Approve Step (Sim)
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setStepRunStates((prev) => ({
                                              ...prev,
                                              [msg.id]: { ...(prev[msg.id] || {}), [idx]: 'skipped' },
                                            }));
                                            void onRecordOperatorSimEvent('step-skipped-sim', {
                                              stepIndex: idx,
                                            });
                                          }}
                                          className={`px-2 py-0.5 text-[11px] font-medium rounded border cursor-pointer ${
                                            simState === 'skipped'
                                              ? 'bg-slate-700 text-white border-slate-700'
                                              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                          }`}
                                        >
                                          Skip
                                        </button>
                                      </div>
                                    )}
                                  </li>
                                );
                              })}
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
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#080B12] border border-slate-200 dark:border-[#243449] text-xs space-y-2">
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
                            {msg.structured.sourceAssessment && (
                              <div className="text-xs text-slate-600 dark:text-slate-300">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  Source Assessment:{' '}
                                </span>
                                {msg.structured.sourceAssessment}
                              </div>
                            )}
                            <ul className="space-y-2">
                              {msg.structured.findings.map((finding, idx) => (
                                <li
                                  key={`${msg.id}-finding-${idx}`}
                                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#151F2E] border border-slate-200 dark:border-[#243449] text-xs space-y-1"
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
                            {msg.structured.contradictions &&
                              msg.structured.contradictions.length > 0 && (
                                <div className="text-xs text-amber-800 dark:text-amber-300">
                                  <span className="font-semibold">Contradictions / Conflicts: </span>
                                  {msg.structured.contradictions.join(' · ')}
                                </div>
                              )}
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
                  )}

                  {msg.role === 'user' && !isEditingThisUserMsg && !isLoading && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMsgId(msg.id);
                        setEditingMsgText(msg.text);
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit &amp; Resend</span>
                    </button>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="mt-1.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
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
                      {isTtsSupported && (
                        <button
                          type="button"
                          onClick={() =>
                            speakingMsgId === msg.id
                              ? stopSpeaking()
                              : speakAssistantText(msg.id, msg.text)
                          }
                          className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5 text-red-700 dark:text-red-400" />
                              <span>Stop Audio</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Read Aloud</span>
                            </>
                          )}
                        </button>
                      )}
                      {speakingMsgId === msg.id && ttsClippedNotice && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-300">
                          Browser TTS capped playback at 1,200 characters.
                        </span>
                      )}
                      {isLastOverall && !isLoading && (
                        <button
                          type="button"
                          onClick={() => void onRegenerateLast()}
                          className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Regenerate</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}

            {isLoading && !isStreamingReply && (
              <div className="flex items-start flex-col">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#A8B6C9] mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-[#F1F5F9]">Sārathi</span>
                  <span aria-hidden="true">·</span>
                  <span>Contacting Cloud AI...</span>
                </div>
                <div className="w-full max-w-md p-4 bg-white dark:bg-[#101722] border border-slate-200 dark:border-[#243449] rounded-2xl space-y-2.5">
                  <div className="h-3 bg-slate-200/80 dark:bg-[#151F2E] rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-slate-200/70 dark:bg-[#151F2E]/80 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            )}

            {errorState && (
              <div
                role="alert"
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  errorState.code === 'MISSING_API_KEY'
                    ? 'bg-amber-50/90 dark:bg-[#151F2E] border-amber-200 dark:border-[#F7BC65]/35'
                    : 'bg-rose-50/90 dark:bg-[#151F2E] border-rose-200 dark:border-[#FC7185]/35'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      errorState.code === 'MISSING_API_KEY'
                        ? 'text-amber-700 dark:text-[#F7BC65]'
                        : 'text-rose-700 dark:text-[#FC7185]'
                    }`}
                  />
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {errorState.code === 'MISSING_API_KEY'
                        ? 'Cloud AI provider is not configured yet'
                        : 'Unable to complete request'}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-[#A8B6C9] leading-relaxed">
                      {errorState.code === 'MISSING_API_KEY'
                        ? 'Your message draft stays safely in the composer below. Once the server-side provider secret is configured in your environment, click Retry Request.'
                        : errorState.message}
                    </p>
                    {errorState.code && (
                      <details className="pt-0.5 text-[11px] text-slate-500 dark:text-[#A8B6C9]">
                        <summary className="cursor-pointer select-none hover:text-slate-800 dark:hover:text-[#F1F5F9]">
                          Technical details
                        </summary>
                        <div className="mt-1 font-mono text-[11px]">
                          Code: {errorState.code}
                          {errorState.code === 'MISSING_API_KEY' ? ` · ${errorState.message}` : ''}
                        </div>
                      </details>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onRetryLast()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-[#F1F5F9] bg-white dark:bg-[#101722] border border-slate-300 dark:border-[#243449] hover:bg-slate-50 dark:hover:bg-[#1C283B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

      {/* Anchored Command Capsule Composer + Active Voice Presence HUD */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="pt-2.5 max-w-3xl mx-auto w-full shrink-0"
      >
        {speechError && (
          <div
            role="status"
            className="mb-2 px-3 py-2 bg-amber-50 dark:bg-[#101A29] border border-amber-200 dark:border-[#F7BC65]/40 rounded-xl text-xs text-amber-900 dark:text-[#F7BC65] flex flex-wrap items-center justify-between gap-2"
          >
            <span>{speechError}</span>
            <div className="flex items-center gap-3 shrink-0">
              {speechErrorIsPolicy && !voicePermission && (
                <button
                  type="button"
                  onClick={() => {
                    void onTogglePermission('voice-microphone').then(() => {
                      setSpeechError(null);
                      setSpeechErrorIsPolicy(false);
                    });
                  }}
                  className="text-[var(--sarathi-mode-accent)] font-semibold hover:underline cursor-pointer"
                >
                  Grant Mic Permission
                </button>
              )}
              <button
                type="button"
                onClick={onOpenPrivacyControls}
                className="text-slate-700 dark:text-[#DCE6F3] hover:underline cursor-pointer"
              >
                Privacy Controls
              </button>
              <button
                type="button"
                onClick={() => {
                  setSpeechError(null);
                  setSpeechErrorIsPolicy(false);
                }}
                className="text-amber-800 dark:text-[#F7BC65] hover:underline font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Voice Presence HUD — rendered only during real listening or active TTS playback */}
        {showVoiceHud && (
          <div
            aria-live="polite"
            className="mb-2 px-3.5 py-2 sarathi-glass border border-[var(--sarathi-mode-border)] rounded-xl flex items-center justify-between gap-3 text-xs text-slate-800 dark:text-[#F2F6FC]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {isListening ? (
                <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-[#35D49A] shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[var(--sarathi-mode-accent)] shrink-0" />
              )}
              <span className="truncate font-medium">
                {isListening
                  ? `Listening (${speechLang})`
                  : `Reading aloud (${speechLang})`}
              </span>
              {ttsClippedNotice && !isListening && (
                <span className="hidden sm:inline text-[11px] text-amber-700 dark:text-[#F7BC65]">
                  · capped at 1,200 chars
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {isListening && <VoiceWaveform analyser={analyserNode} isActive={isListening} />}
              <button
                type="button"
                onClick={() => {
                  if (isListening) stopVoiceRecognition();
                  if (speakingMsgId !== null) stopSpeaking();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-100 dark:bg-[#152236] hover:bg-slate-200 dark:hover:bg-[#1C2E49] text-slate-800 dark:text-[#F2F6FC] cursor-pointer"
              >
                <Square className="w-3 h-3" />
                <span>Stop</span>
              </button>
            </div>
          </div>
        )}

        <div className="relative flex items-end gap-1.5 sm:gap-2 sarathi-glass border border-slate-200/90 dark:border-[rgba(142,185,221,0.18)] focus-within:border-[var(--sarathi-mode-accent)] focus-within:ring-2 focus-within:ring-[var(--sarathi-mode-soft)] rounded-2xl p-2 sm:p-2.5 shadow-sm dark:shadow-[0_14px_36px_rgba(0,0,0,0.42)] transition-[border-color,box-shadow]">
          {/* Accessible Composer Settings Popover (Voice Lang, Auto Reply, Memory, Excerpt) */}
          <div ref={settingsPopoverRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setComposerSettingsOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={composerSettingsOpen}
              aria-label="Composer voice and context settings"
              title="Voice & context settings"
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                composerSettingsOpen
                  ? 'bg-[var(--sarathi-mode-soft)] text-[var(--sarathi-mode-accent)] border-[var(--sarathi-mode-border)]'
                  : 'bg-slate-50/80 dark:bg-[#0A111D]/80 text-slate-600 dark:text-[#9AAEC5] border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:text-slate-900 dark:hover:text-[#F2F6FC] hover:bg-slate-100 dark:hover:bg-[#152236]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {composerSettingsOpen && (
              <div
                role="dialog"
                aria-label="Voice and session controls"
                className="sarathi-dialog-enter absolute bottom-full left-0 mb-2 z-40 w-64 bg-white dark:bg-[#0A111D] border border-slate-200 dark:border-[rgba(142,185,221,0.18)] rounded-2xl shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.55)] p-3.5 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-slate-500 dark:text-[#9AAEC5]">
                    Composer Controls
                  </span>
                  <span
                    className={`text-[10.5px] font-medium ${
                      !voicePermission || browserMicPermission === 'denied'
                        ? 'text-amber-700 dark:text-[#F7BC65]'
                        : 'text-emerald-700 dark:text-[#35D49A]'
                    }`}
                  >
                    {!voicePermission
                      ? 'Mic Revoked'
                      : browserMicPermission === 'denied'
                        ? 'Mic Denied'
                        : 'Mic Ready'}
                  </span>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="sarathi-speech-lang"
                    className="block text-[11px] font-medium text-slate-700 dark:text-[#DCE6F3]"
                  >
                    Voice Language
                  </label>
                  <select
                    id="sarathi-speech-lang"
                    value={speechLang}
                    onChange={(e) => setSpeechLang(e.target.value as SpeechLang)}
                    disabled={isListening}
                    aria-label="Speech recognition and playback language"
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#101A29] text-slate-900 dark:text-[#F2F6FC] border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl focus:outline-none focus:border-[var(--sarathi-mode-accent)]"
                  >
                    {SPEECH_LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>

                {isTtsSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      if (voiceOutputEnabled) stopSpeaking();
                      setVoiceOutputEnabled((prev) => !prev);
                    }}
                    aria-pressed={voiceOutputEnabled}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                      voiceOutputEnabled
                        ? 'bg-[var(--sarathi-mode-soft)] text-[var(--sarathi-mode-accent)] border-[var(--sarathi-mode-border)]'
                        : 'bg-slate-50 dark:bg-[#101A29] text-slate-700 dark:text-[#DCE6F3] border-slate-200 dark:border-[rgba(142,185,221,0.16)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {voiceOutputEnabled ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      <span>Auto Voice Reply</span>
                    </span>
                    <span className="font-mono text-[10px]">
                      {voiceOutputEnabled ? 'On' : 'Off'}
                    </span>
                  </button>
                )}

                <div className="pt-2 border-t border-slate-200/80 dark:border-[rgba(142,185,221,0.14)] space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMemoryDrawer((prev) => !prev);
                      setComposerSettingsOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] hover:bg-slate-100 dark:hover:bg-[#152236] rounded-xl transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Bookmark className="w-3.5 h-3.5 text-[var(--sarathi-mode-accent)]" />
                      <span>Session Memory</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
                      {memoryPaused ? 'Paused' : memoryNotes.length}
                    </span>
                  </button>

                  {activeMode === 'research' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowUntrustedBox((prev) => !prev);
                        setComposerSettingsOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#DCE6F3] hover:bg-slate-100 dark:hover:bg-[#152236] rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FileSearch className="w-3.5 h-3.5 text-[var(--sarathi-mode-accent)]" />
                        <span>Source Excerpt</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-[#9AAEC5]">
                        {untrustedText.trim() ? 'Loaded' : 'Empty'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <label htmlFor="sarathi-prompt" className="sr-only">
            Message Sārathi
          </label>
          <textarea
            ref={textareaRef}
            id="sarathi-prompt"
            rows={1}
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
                ? 'Listening... speak clearly to transcribe'
                : activeMode === 'operator'
                  ? 'Describe a task to decompose into bounded plan steps...'
                  : activeMode === 'research'
                    ? 'Ask Sārathi to evaluate evidence, specs, or an excerpt...'
                    : 'Ask Sārathi anything...'
            }
            className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-slate-900 dark:text-[#F2F6FC] placeholder:text-slate-400 dark:placeholder:text-[#9AAEC5]/60 focus:outline-none px-1.5 py-2 max-h-36 overflow-y-auto"
          />

          <button
            type="button"
            onClick={() => void handleToggleVoiceInput()}
            disabled={!isSpeechSupported || isLoading}
            aria-label={
              !isSpeechSupported
                ? 'Voice input unavailable in this browser'
                : !voicePermission
                  ? 'Voice dictation blocked by permission setting'
                  : isListening
                    ? 'Stop voice transcription'
                    : 'Start voice transcription'
            }
            aria-pressed={isListening}
            title={
              !isSpeechSupported
                ? 'Speech recognition is not supported in this browser'
                : !voicePermission
                  ? 'Voice Microphone permission revoked in Privacy & Controls'
                  : isListening
                    ? 'Stop voice transcription'
                    : 'Transcribe voice to text'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              !isSpeechSupported || isLoading
                ? 'bg-slate-100 dark:bg-[#0A111D] text-slate-400 dark:text-[#9AAEC5]/40 border-slate-200 dark:border-[rgba(142,185,221,0.12)] cursor-not-allowed'
                : !voicePermission || browserMicPermission === 'denied'
                  ? 'bg-amber-50 dark:bg-[#0A111D] text-amber-800 dark:text-[#F7BC65] border-amber-300 dark:border-[#F7BC65]/40 hover:bg-amber-100 dark:hover:bg-[#152236] cursor-pointer'
                  : isListening
                    ? 'bg-emerald-50 dark:bg-[#0A111D] text-emerald-700 dark:text-[#35D49A] border-emerald-300 dark:border-[#35D49A]/50 hover:bg-emerald-100 dark:hover:bg-[#152236] cursor-pointer'
                    : 'bg-slate-50/80 dark:bg-[#0A111D]/80 text-slate-700 dark:text-[#DCE6F3] border-slate-200/80 dark:border-[rgba(142,185,221,0.16)] hover:bg-slate-100 dark:hover:bg-[#152236] cursor-pointer'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stop</span>
              </>
            ) : !voicePermission ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mic Off</span>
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-[#F2F6FC] bg-slate-100 dark:bg-[#152236] hover:bg-slate-200 dark:hover:bg-[#1C2E49] border border-slate-200 dark:border-[rgba(142,185,221,0.2)] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-[var(--sarathi-mode-soft)] dark:text-[#F2F6FC] dark:border dark:border-[var(--sarathi-mode-border)] dark:hover:brightness-110 disabled:bg-slate-300 dark:disabled:bg-[#0A111D] dark:disabled:border-[rgba(142,185,221,0.12)] dark:disabled:text-[#9AAEC5]/40 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Send</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[10.5px] text-slate-500 dark:text-[#9AAEC5]/80 flex items-center justify-between gap-2 px-1.5">
          <span>Enter to send · Shift+Enter for new line</span>
          <span className="hidden sm:inline">Ephemeral session · Synthetic data only</span>
        </p>
      </form>
    </div>
  );
}

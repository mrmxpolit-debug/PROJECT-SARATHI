import { useEffect, useRef, useState } from 'react';
import type { OrbState, SarathiMode } from '../types/sarathi';

export type CoreVisualState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'responding'
  | 'speaking'
  | 'error'
  | 'unconfigured'
  | 'mic-disabled';

interface SarathiCoreProps {
  state: CoreVisualState;
  mode?: SarathiMode;
  size?: 'hero' | 'compact';
  className?: string;
}

export function deriveCoreState(input: {
  orbState: OrbState;
  isListening: boolean;
  isLoading: boolean;
  isStreamingReply: boolean;
  isSpeaking: boolean;
  hasError: boolean;
  aiConfigured: boolean | null;
  micDisabled: boolean;
}): CoreVisualState {
  if (input.hasError || input.orbState === 'error') return 'error';
  if (input.isListening) return 'listening';
  if (input.isStreamingReply) return 'responding';
  if (input.isSpeaking) return 'speaking';
  if (input.isLoading) return 'processing';
  if (input.aiConfigured === false) return 'unconfigured';
  if (input.micDisabled) return 'mic-disabled';
  return 'idle';
}

export function getCoreStateLabel(state: CoreVisualState): string {
  switch (state) {
    case 'listening':
      return 'Listening · Mic active';
    case 'processing':
      return 'Processing request';
    case 'responding':
      return 'Streaming response';
    case 'speaking':
      return 'Reading aloud';
    case 'error':
      return 'Attention needed';
    case 'unconfigured':
      return 'Standby · Setup needed';
    case 'mic-disabled':
      return 'Ready · Mic off';
    case 'idle':
    default:
      return 'Ready';
  }
}

export function SarathiCore({
  state,
  mode = 'companion',
  size = 'hero',
  className = '',
}: SarathiCoreProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const isStatic = state === 'error' || state === 'unconfigured' || state === 'mic-disabled';
  const strokeColor =
    state === 'error'
      ? 'var(--sarathi-error)'
      : state === 'listening'
        ? 'var(--sarathi-success)'
        : state === 'unconfigured' || state === 'mic-disabled'
          ? 'var(--sarathi-text-secondary)'
          : 'var(--sarathi-mode-accent)';

  const secondaryColor =
    state === 'error'
      ? 'var(--sarathi-error)'
      : state === 'listening'
        ? 'var(--sarathi-mode-accent)'
        : state === 'unconfigured'
          ? 'var(--sarathi-text-secondary)'
          : 'var(--sarathi-mode-secondary)';

  const haloClass =
    state === 'listening'
      ? 'sarathi-core-halo-listening'
      : state === 'responding' || state === 'speaking'
        ? 'sarathi-core-halo-responding'
        : isStatic
          ? ''
          : 'sarathi-core-halo-idle';

  const outerArcClass =
    state === 'processing'
      ? 'sarathi-core-ring-active'
      : isStatic
        ? ''
        : 'sarathi-core-ring-slow';

  const innerArcClass =
    state === 'processing' || state === 'responding' || state === 'speaking'
      ? 'sarathi-core-ring-reverse'
      : isStatic
        ? ''
        : 'sarathi-core-ring-reverse';

  const tiltAClass =
    state === 'processing'
      ? 'sarathi-core-tilt-a-fast'
      : isStatic
        ? 'sarathi-core-tilt-a'
        : 'sarathi-core-tilt-a-spin';

  const tiltBClass =
    state === 'processing'
      ? 'sarathi-core-tilt-b-fast'
      : isStatic
        ? 'sarathi-core-tilt-b'
        : 'sarathi-core-tilt-b-spin';

  const pauseClass = inViewport && tabVisible ? '' : 'sarathi-paused';

  const dimensions =
    size === 'compact'
      ? 'w-10 h-10'
      : 'w-[clamp(148px,21vh,228px)] h-[clamp(148px,21vh,228px)] sm:w-[clamp(192px,27vh,256px)] sm:h-[clamp(192px,27vh,256px)]';

  const modeOpacity = state === 'unconfigured' ? 0.55 : 1;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Sārathi Nexus Core — ${mode} mode — ${getCoreStateLabel(state)}`}
      className={`sarathi-core-perspective relative inline-flex items-center justify-center shrink-0 select-none ${dimensions} ${pauseClass} ${className}`}
    >
      {/* Layer 1: Ambient radial glow projection */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 rounded-full pointer-events-none ${haloClass}`}
        style={{
          background: `radial-gradient(circle at 50% 48%, ${
            state === 'error'
              ? 'rgba(252,113,133,0.22)'
              : state === 'unconfigured'
                ? 'rgba(154,174,197,0.12)'
                : state === 'listening'
                  ? 'rgba(53,212,154,0.24)'
                  : 'var(--sarathi-halo)'
          } 0%, transparent 70%)`,
        }}
      />

      {/* Layer 2: 3D tilted CSS glass orbital rings (hero size only) */}
      {size === 'hero' && (
        <>
          <div
            aria-hidden="true"
            className={`absolute inset-[8%] rounded-full border border-[var(--sarathi-mode-border)] pointer-events-none transition-colors duration-250 ${tiltAClass}`}
            style={{
              opacity: state === 'unconfigured' ? 0.35 : 0.7,
              borderColor: strokeColor,
              boxShadow:
                state === 'unconfigured' ? 'none' : `inset 0 0 18px var(--sarathi-mode-soft)`,
            }}
          >
            <span
              className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
              style={{
                backgroundColor: strokeColor,
                opacity: modeOpacity,
              }}
            />
          </div>
          <div
            aria-hidden="true"
            className={`absolute inset-[13%] rounded-full border border-dashed pointer-events-none transition-colors duration-250 ${tiltBClass}`}
            style={{
              opacity: state === 'unconfigured' ? 0.28 : 0.52,
              borderColor: secondaryColor,
            }}
          >
            <span
              className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: secondaryColor,
                opacity: modeOpacity,
              }}
            />
          </div>
        </>
      )}

      {/* Layer 3: Precision holographic SVG geometry + SĀRATHI chakra nucleus */}
      <svg
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="nexusGlassFill" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={state === 'unconfigured' ? 0.1 : 0.22} />
            <stop offset="55%" stopColor="var(--sarathi-surface)" stopOpacity="0.84" />
            <stop offset="100%" stopColor="var(--sarathi-canvas)" stopOpacity="0.96" />
          </radialGradient>
        </defs>

        {/* Streaming / speaking ripple ring */}
        {(state === 'responding' || state === 'speaking') && (
          <circle
            cx="110"
            cy="110"
            r="84"
            stroke={strokeColor}
            strokeOpacity="0.45"
            strokeWidth="1.25"
            className="sarathi-core-ripple"
          />
        )}

        {/* Concentric hairline reference rings */}
        <circle
          cx="110"
          cy="110"
          r="94"
          stroke={strokeColor}
          strokeOpacity={state === 'unconfigured' ? 0.14 : 0.2}
          strokeWidth="1"
        />
        <circle
          cx="110"
          cy="110"
          r="76"
          stroke={strokeColor}
          strokeOpacity={state === 'unconfigured' ? 0.12 : 0.18}
          strokeWidth="0.9"
          strokeDasharray="2 8"
        />

        {/* Mode-distinct geometric overlay (Aurora circles · Command octagon · Prism triangle/diamond) */}
        {size === 'hero' && mode === 'operator' && (
          <polygon
            points="110,20 174,46 200,110 174,174 110,200 46,174 20,110 46,46"
            stroke={strokeColor}
            strokeOpacity={state === 'unconfigured' ? 0.18 : 0.34}
            strokeWidth="1"
            fill="none"
          />
        )}
        {size === 'hero' && mode === 'research' && (
          <g stroke={secondaryColor} strokeOpacity={state === 'unconfigured' ? 0.18 : 0.34} strokeWidth="1">
            <polygon points="110,18 190,156 30,156" fill="none" />
            <polygon points="110,202 190,64 30,64" fill="none" strokeOpacity={state === 'unconfigured' ? 0.1 : 0.2} />
          </g>
        )}

        {/* Fine radial graduation spokes (12 ticks) */}
        {size === 'hero' && (
          <g stroke={strokeColor} strokeOpacity={state === 'unconfigured' ? 0.18 : 0.32} strokeWidth="1">
            <line x1="110" y1="14" x2="110" y2="24" />
            <line x1="110" y1="196" x2="110" y2="206" />
            <line x1="14" y1="110" x2="24" y2="110" />
            <line x1="196" y1="110" x2="206" y2="110" />
            <line x1="158" y1="26.8" x2="153" y2="35.5" />
            <line x1="67" y1="184.5" x2="62" y2="193.2" />
            <line x1="193.2" y1="62" x2="184.5" y2="67" />
            <line x1="35.5" y1="153" x2="26.8" y2="158" />
            <line x1="193.2" y1="158" x2="184.5" y2="153" />
            <line x1="35.5" y1="67" x2="26.8" y2="62" />
            <line x1="158" y1="193.2" x2="153" y2="184.5" />
            <line x1="67" y1="35.5" x2="62" y2="26.8" />
          </g>
        )}

        {/* Outer rotating orbital arcs */}
        <g className={outerArcClass} opacity={modeOpacity}>
          <path
            d="M 110 16 A 94 94 0 0 1 196 72"
            stroke={strokeColor}
            strokeOpacity="0.8"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M 110 204 A 94 94 0 0 1 24 148"
            stroke={secondaryColor}
            strokeOpacity="0.48"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle cx="110" cy="16" r="3" fill={strokeColor} />
        </g>

        {/* Inner counter-rotating orbital arcs */}
        <g className={innerArcClass} opacity={modeOpacity}>
          <path
            d="M 164 56 A 76 76 0 0 1 169 156"
            stroke={secondaryColor}
            strokeOpacity="0.62"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M 56 164 A 76 76 0 0 1 51 64"
            stroke={strokeColor}
            strokeOpacity="0.36"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>

        {/* Translucent glass nucleus sphere */}
        <circle
          cx="110"
          cy="110"
          r="46"
          fill="url(#nexusGlassFill)"
          stroke={strokeColor}
          strokeOpacity={state === 'unconfigured' ? 0.36 : 0.6}
          strokeWidth="1.4"
        />
        {/* Subtle specular arc */}
        <path
          d="M 80 86 A 38 38 0 0 1 124 75"
          stroke="#FFFFFF"
          strokeOpacity={state === 'unconfigured' ? 0.14 : 0.32}
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Eight-spoke SĀRATHI chakra nucleus */}
        <g
          stroke={strokeColor}
          strokeLinecap="round"
          opacity={state === 'unconfigured' ? 0.68 : 0.96}
          className={state === 'processing' ? 'sarathi-core-ring-active' : ''}
        >
          <circle cx="110" cy="110" r="30" strokeWidth="1.85" strokeOpacity="0.92" />
          <circle cx="110" cy="110" r="8.5" strokeWidth="1.8" strokeOpacity="0.95" />
          <circle cx="110" cy="110" r="3" fill={strokeColor} stroke="none" />
          <path
            d="M110 80V101.5M110 118.5V140M80 110H101.5M118.5 110H140M88.8 88.8L104 104M116 116L131.2 131.2M131.2 88.8L116 104M104 116L88.8 131.2"
            strokeWidth="1.6"
            strokeOpacity="0.9"
          />
        </g>
      </svg>
    </div>
  );
}

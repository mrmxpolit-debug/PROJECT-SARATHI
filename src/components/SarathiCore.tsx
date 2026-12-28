import { useEffect, useId, useMemo, useRef, useState } from 'react';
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
  analyser?: AnalyserNode | null;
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

function detectLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData) || cores <= 2;
}

export function SarathiCore({
  state,
  mode = 'companion',
  size = 'hero',
  analyser = null,
  className = '',
}: SarathiCoreProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const ringExpandRef = useRef<HTMLDivElement | null>(null);
  const audioAuraRef = useRef<HTMLDivElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  );
  const isLowPower = useMemo(() => detectLowPowerDevice(), []);

  // Pause decorative animations when scrolled out of view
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

  // Pause decorative animations when tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Controlled pointer-driven parallax strictly on the core (desktop fine pointer + motion allowed)
  useEffect(() => {
    if (size !== 'hero' || typeof window === 'undefined') return;
    const sceneEl = sceneRef.current;
    const hostEl = containerRef.current;
    if (!sceneEl || !hostEl) return;

    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    const handleMove = (event: PointerEvent) => {
      if (!inViewport || !tabVisible) return;
      const rect = hostEl.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      sceneEl.style.setProperty('--sarathi-tilt-x', `${(-ny * 9).toFixed(2)}deg`);
      sceneEl.style.setProperty('--sarathi-tilt-y', `${(nx * 10.5).toFixed(2)}deg`);
    };

    const handleLeave = () => {
      sceneEl.style.setProperty('--sarathi-tilt-x', '0deg');
      sceneEl.style.setProperty('--sarathi-tilt-y', '0deg');
    };

    hostEl.addEventListener('pointermove', handleMove);
    hostEl.addEventListener('pointerleave', handleLeave);
    return () => {
      hostEl.removeEventListener('pointermove', handleMove);
      hostEl.removeEventListener('pointerleave', handleLeave);
      sceneEl.style.setProperty('--sarathi-tilt-x', '0deg');
      sceneEl.style.setProperty('--sarathi-tilt-y', '0deg');
    };
  }, [size, inViewport, tabVisible]);

  // Real microphone amplitude drives glass ring expansion + aura glow (zero fabricated waveform)
  useEffect(() => {
    const auraEl = audioAuraRef.current;
    const expandEl = ringExpandRef.current;
    if (!auraEl) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (state !== 'listening' || !analyser || !inViewport || !tabVisible || reducedMotion) {
      auraEl.style.transform = 'scale(1)';
      auraEl.style.opacity = '0.92';
      expandEl?.style.setProperty('--sarathi-ring-expand', state === 'listening' ? '1.045' : '1');
      return;
    }

    const bins = new Uint8Array(analyser.frequencyBinCount);
    let rafId = 0;
    let smoothed = 0;

    const tick = () => {
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      const sampleCount = Math.min(bins.length, 28);
      for (let i = 0; i < sampleCount; i += 1) {
        sum += bins[i] ?? 0;
      }
      const level = sampleCount > 0 ? sum / (sampleCount * 255) : 0;
      smoothed = smoothed * 0.72 + level * 0.28;

      const auraScale = 1 + smoothed * 0.18;
      const auraOpacity = Math.min(1, 0.74 + smoothed * 0.42);
      const ringExpand = 1.02 + smoothed * 0.14;

      auraEl.style.transform = `scale(${auraScale.toFixed(3)})`;
      auraEl.style.opacity = auraOpacity.toFixed(3);
      expandEl?.style.setProperty('--sarathi-ring-expand', ringExpand.toFixed(3));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      auraEl.style.transform = 'scale(1)';
      auraEl.style.opacity = '0.92';
      expandEl?.style.setProperty('--sarathi-ring-expand', '1');
    };
  }, [state, analyser, inViewport, tabVisible]);

  const isStatic = state === 'error' || state === 'unconfigured' || state === 'mic-disabled';
  const isUnavailable = state === 'error' || state === 'unconfigured';
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';
  const isStreaming = state === 'responding';
  const isSpeaking = state === 'speaking';
  const isActiveWave = isStreaming || isSpeaking;

  const keyColor =
    state === 'error'
      ? 'var(--sarathi-error)'
      : isListening
        ? 'var(--sarathi-success)'
        : isUnavailable || state === 'mic-disabled'
          ? 'var(--sarathi-text-secondary)'
          : 'var(--sarathi-mode-accent)';

  const secondaryColor =
    state === 'error'
      ? 'var(--sarathi-error)'
      : isListening
        ? 'var(--sarathi-mode-accent)'
        : isUnavailable
          ? 'var(--sarathi-text-secondary)'
          : 'var(--sarathi-mode-secondary)';

  const dispersionColor = isUnavailable
    ? 'rgba(169,187,210,0.28)'
    : 'var(--sarathi-mode-dispersion)';

  const haloClass = isListening
    ? analyser
      ? ''
      : 'sarathi-core-halo-listening'
    : isActiveWave
      ? 'sarathi-core-halo-responding'
      : isStatic
        ? ''
        : 'sarathi-core-halo-idle';

  const orbitAClass = isProcessing
    ? 'sarathi-core-orbit-a-fast'
    : isListening
      ? 'sarathi-core-orbit-a-listen'
      : isStatic
        ? 'sarathi-core-orbit-a-static'
        : 'sarathi-core-orbit-a-spin';

  const orbitBClass = isProcessing
    ? 'sarathi-core-orbit-b-fast'
    : isListening
      ? 'sarathi-core-orbit-b-listen'
      : isStatic
        ? 'sarathi-core-orbit-b-static'
        : 'sarathi-core-orbit-b-spin';

  const orbitCClass = isProcessing
    ? 'sarathi-core-orbit-c-fast'
    : isStatic
      ? 'sarathi-core-orbit-c-static'
      : 'sarathi-core-orbit-c-spin';

  const outerArcClass = isProcessing
    ? 'sarathi-core-ring-active'
    : isStatic
      ? ''
      : 'sarathi-core-ring-slow';

  const innerArcClass = isStatic ? '' : 'sarathi-core-ring-reverse';

  const pauseClass = inViewport && tabVisible ? '' : 'sarathi-paused';
  const qualityClass = isLowPower ? 'sarathi-low-power' : '';

  const dimensions =
    size === 'compact'
      ? 'w-10 h-10'
      : 'w-[clamp(168px,22vh,214px)] h-[clamp(168px,22vh,214px)] sm:w-[clamp(228px,29vh,280px)] sm:h-[clamp(228px,29vh,280px)] xl:w-[clamp(264px,32vh,320px)] xl:h-[clamp(264px,32vh,320px)]';

  const modeOpacity = state === 'unconfigured' ? 0.52 : 1;
  const outerShellFillId = `nx-shell-${uid}`;
  const innerGlassFillId = `nx-inner-${uid}`;
  const causticId = `nx-caustic-${uid}`;
  const metalRimId = `nx-metal-${uid}`;
  const prismFacetId = `nx-facet-${uid}`;
  const spokeGradId = `nx-spoke-${uid}`;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Sārathi Nexus X 3D Core — ${mode} mode — ${getCoreStateLabel(state)}`}
      className={`sarathi-core-3d-stage relative inline-flex items-center justify-center shrink-0 select-none ${dimensions} ${pauseClass} ${qualityClass} ${className}`}
    >
      {/* Z1→Z2 Soft volumetric key-light bloom (audio-reactive during authorized mic listening) */}
      <div
        ref={audioAuraRef}
        aria-hidden="true"
        className={`absolute -inset-[14%] rounded-full pointer-events-none transition-colors duration-500 ${haloClass}`}
        style={{
          background: `radial-gradient(circle at 50% 48%, ${
            state === 'error'
              ? 'rgba(252,113,133,0.3)'
              : state === 'unconfigured'
                ? 'rgba(169,187,210,0.12)'
                : isListening
                  ? 'rgba(53,212,154,0.34)'
                  : 'var(--sarathi-halo)'
          } 0%, ${
            state === 'error'
              ? 'rgba(252,113,133,0.08)'
              : state === 'unconfigured'
                ? 'transparent'
                : 'var(--sarathi-halo-secondary)'
          } 40%, transparent 72%)`,
        }}
      />

      {/* Diffused sculptural shadow suspended below the glass sphere */}
      {size === 'hero' && (
        <div
          aria-hidden="true"
          className={`absolute -bottom-[1%] left-1/2 -translate-x-1/2 w-[58%] h-[10%] rounded-full pointer-events-none ${
            isStatic ? '' : 'sarathi-core-shadow-idle'
          }`}
          style={{
            background:
              'radial-gradient(ellipse at center, var(--sarathi-core-shadow) 0%, transparent 74%)',
          }}
        />
      )}

      {/* Controlled pointer-parallax 3D sculpture scene */}
      <div
        ref={sceneRef}
        className="sarathi-core-3d-scene relative w-full h-full flex items-center justify-center"
      >
        {size === 'hero' && (
          <>
            {/* Audio-reactive expansion envelope for the 3 intersecting gyroscopic glass rings */}
            <div
              ref={ringExpandRef}
              aria-hidden="true"
              className="sarathi-ring-audio-expand absolute inset-0 pointer-events-none"
            >
              {/* Gyroscopic Glass Ring A — Primary beveled metallic/glass torus */}
              <div
                className={`sarathi-core-3d-plane absolute inset-[2%] rounded-full pointer-events-none ${orbitAClass}`}
                style={{
                  border: `2px solid ${keyColor}`,
                  opacity: state === 'unconfigured' ? 0.28 : isListening ? 0.92 : 0.78,
                  boxShadow:
                    state === 'unconfigured'
                      ? 'none'
                      : `inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(0,0,0,0.35), inset 0 0 24px var(--sarathi-mode-soft), 0 0 22px var(--sarathi-mode-soft)`,
                }}
              >
                <span
                  className="absolute -top-[4.5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, #FFFFFF, ${keyColor})`,
                    boxShadow: `0 0 14px ${keyColor}`,
                    opacity: modeOpacity,
                  }}
                />
                <span
                  className="absolute -bottom-[3.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: secondaryColor,
                    boxShadow: `0 0 10px ${secondaryColor}`,
                    opacity: modeOpacity * 0.85,
                  }}
                />
              </div>

              {/* Gyroscopic Glass Ring B — Cross-tilted optical glass band */}
              <div
                className={`sarathi-core-3d-plane absolute inset-[8%] rounded-full pointer-events-none ${orbitBClass}`}
                style={{
                  border: `1.5px solid ${secondaryColor}`,
                  opacity: state === 'unconfigured' ? 0.22 : isListening ? 0.8 : 0.62,
                  boxShadow:
                    state === 'unconfigured'
                      ? 'none'
                      : 'inset 0 1px 0 rgba(255,255,255,0.42), 0 0 14px var(--sarathi-mode-soft)',
                }}
              >
                <span
                  className="absolute top-1/2 -right-[4px] -translate-y-1/2 w-2 h-2 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, #FFFFFF, ${secondaryColor})`,
                    boxShadow: `0 0 12px ${secondaryColor}`,
                    opacity: modeOpacity,
                  }}
                />
                <span
                  className="absolute top-1/2 -left-[3px] -translate-y-1/2 w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: keyColor,
                    opacity: modeOpacity * 0.8,
                  }}
                />
              </div>

              {/* Gyroscopic Glass Ring C — High-inclination dispersion ring */}
              <div
                className={`sarathi-core-3d-plane absolute inset-[14%] rounded-full pointer-events-none ${orbitCClass}`}
                style={{
                  border: `1.25px solid ${dispersionColor}`,
                  opacity: state === 'unconfigured' ? 0.16 : isListening ? 0.62 : 0.44,
                  boxShadow: state === 'unconfigured' ? 'none' : 'inset 0 1px 0 rgba(255,255,255,0.34)',
                }}
              >
                <span
                  className="absolute -top-[3px] left-[28%] w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: '#F0F6FF',
                    boxShadow: `0 0 9px ${keyColor}`,
                    opacity: modeOpacity * 0.9,
                  }}
                />
                <span
                  className="absolute -bottom-[2.5px] right-[26%] w-1 h-1 rounded-full"
                  style={{
                    backgroundColor: '#F0F6FF',
                    opacity: modeOpacity * 0.72,
                  }}
                />
              </div>
            </div>

            {/* Subtle chromatic dispersion ring around transparent outer glass shell */}
            {!isLowPower && (
              <div
                aria-hidden="true"
                className={`absolute inset-[13%] rounded-full pointer-events-none transition-opacity duration-500 ${
                  isStatic ? '' : 'sarathi-dispersion-ring'
                }`}
                style={{
                  opacity: state === 'unconfigured' ? 0.14 : 0.34,
                  background: `conic-gradient(from 0deg, transparent 0deg, ${keyColor} 42deg, transparent 102deg, ${secondaryColor} 165deg, transparent 228deg, ${dispersionColor} 290deg, transparent 360deg)`,
                  WebkitMaskImage:
                    'radial-gradient(closest-side, transparent 94%, black 96%, black 99%, transparent 100%)',
                  maskImage:
                    'radial-gradient(closest-side, transparent 94%, black 96%, black 99%, transparent 100%)',
                }}
              />
            )}

            {/* Outer Transparent Liquid-Glass Shell (physical reflection + refraction look) */}
            <div
              aria-hidden="true"
              className="sarathi-core-3d-glass-blur absolute inset-[16%] rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.035) 36%, rgba(8,14,26,0.12) 72%, rgba(255,255,255,0.06) 100%)',
                backdropFilter: isLowPower ? undefined : 'blur(6px) saturate(135%)',
                WebkitBackdropFilter: isLowPower ? undefined : 'blur(6px) saturate(135%)',
                border: '1px solid rgba(235, 246, 255, 0.22)',
                boxShadow: `inset 0 2px 10px rgba(255,255,255,0.22), inset 0 -16px 34px -18px var(--sarathi-core-rim), 0 18px 42px -18px rgba(0,0,0,0.55)`,
                opacity: state === 'unconfigured' ? 0.56 : 0.94,
              }}
            />

            {/* MODE 1 — COMPANION: Flowing Liquid-Glass Spherical Lattice */}
            <div
              aria-hidden="true"
              className="sarathi-morph-layer absolute inset-[19%] rounded-full pointer-events-none flex items-center justify-center"
              style={{
                opacity: mode === 'companion' ? (state === 'unconfigured' ? 0.28 : 0.86) : 0,
                transform: mode === 'companion' ? 'scale(1)' : 'scale(0.8)',
              }}
            >
              <div
                className={`relative w-full h-full rounded-full ${
                  isStatic
                    ? ''
                    : isProcessing
                      ? 'sarathi-core-meridian-fast'
                      : 'sarathi-core-meridian-spin'
                }`}
              >
                {[0, 45, 90, 135].map((deg) => (
                  <span
                    key={deg}
                    className="absolute inset-0 rounded-full"
                    style={{
                      border: `1px solid ${deg % 90 === 0 ? keyColor : secondaryColor}`,
                      opacity: deg % 90 === 0 ? 0.44 : 0.28,
                      transform: `rotateY(${deg}deg)`,
                    }}
                  />
                ))}
                {/* Horizontal latitude ring */}
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    border: `1px solid ${secondaryColor}`,
                    opacity: 0.32,
                    transform: 'rotateX(76deg)',
                  }}
                />
              </div>
            </div>

            {/* MODE 2 — OPERATOR: Multi-Plane Precision 3D Polyhedron Cage */}
            <div
              aria-hidden="true"
              className="sarathi-morph-layer absolute inset-[17%] pointer-events-none flex items-center justify-center"
              style={{
                opacity: mode === 'operator' ? (state === 'unconfigured' ? 0.3 : 0.92) : 0,
                transform:
                  mode === 'operator' ? 'scale(1) rotate(0deg)' : 'scale(0.78) rotate(-26deg)',
              }}
            >
              <div
                className={`relative w-full h-full flex items-center justify-center ${
                  isStatic
                    ? ''
                    : isProcessing
                      ? 'sarathi-core-polyhedron-fast'
                      : 'sarathi-core-polyhedron-spin'
                }`}
              >
                {[
                  { rot: 'rotateY(0deg)', stroke: keyColor, op: 0.68 },
                  { rot: 'rotateY(60deg)', stroke: secondaryColor, op: 0.48 },
                  { rot: 'rotateX(90deg)', stroke: keyColor, op: 0.42 },
                ].map((plane, idx) => (
                  <svg
                    key={idx}
                    viewBox="0 0 200 200"
                    className="absolute inset-0 w-full h-full overflow-visible"
                    style={{ transform: plane.rot }}
                    fill="none"
                  >
                    <polygon
                      points="100,10 164,36 190,100 164,164 100,190 36,164 10,100 36,36"
                      stroke={plane.stroke}
                      strokeOpacity={plane.op}
                      strokeWidth="1.25"
                    />
                    <polygon
                      points="100,32 148,52 168,100 148,148 100,168 52,148 32,100 52,52"
                      stroke={secondaryColor}
                      strokeOpacity={plane.op * 0.62}
                      strokeWidth="0.9"
                      strokeDasharray="5 5"
                    />
                  </svg>
                ))}
              </div>
            </div>

            {/* MODE 3 — RESEARCH: Layered Crystalline Octahedral Prism */}
            <div
              aria-hidden="true"
              className="sarathi-morph-layer absolute inset-[16%] pointer-events-none flex items-center justify-center"
              style={{
                opacity: mode === 'research' ? (state === 'unconfigured' ? 0.3 : 0.94) : 0,
                transform:
                  mode === 'research' ? 'scale(1) rotate(0deg)' : 'scale(0.78) rotate(28deg)',
              }}
            >
              <div
                className={`relative w-full h-full flex items-center justify-center ${
                  isStatic
                    ? ''
                    : isProcessing
                      ? 'sarathi-core-prism-fast'
                      : 'sarathi-core-prism-spin'
                }`}
              >
                {[
                  { rot: 'rotateY(0deg)', fillOp: 0.12 },
                  { rot: 'rotateY(60deg)', fillOp: 0.08 },
                ].map((crystal, idx) => (
                  <svg
                    key={idx}
                    viewBox="0 0 200 200"
                    className="absolute inset-0 w-full h-full overflow-visible"
                    style={{ transform: crystal.rot }}
                    fill="none"
                  >
                    <polygon
                      points="100,10 182,148 18,148"
                      fill={`url(#${prismFacetId})`}
                      fillOpacity={crystal.fillOp}
                      stroke={keyColor}
                      strokeOpacity="0.68"
                      strokeWidth="1.2"
                    />
                    <polygon
                      points="100,190 182,52 18,52"
                      fill={`url(#${prismFacetId})`}
                      fillOpacity={crystal.fillOp * 0.7}
                      stroke={secondaryColor}
                      strokeOpacity="0.52"
                      strokeWidth="1.05"
                    />
                  </svg>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Inner Optical Core + Suspended Luminous Metallic Chakra */}
        <svg
          viewBox="0 0 220 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full h-full overflow-visible"
          style={size === 'hero' ? { transform: 'translateZ(12px)' } : undefined}
          aria-hidden="true"
        >
          <defs>
            {/* Outer shell specular sheen */}
            <radialGradient id={outerShellFillId} cx="32%" cy="24%" r="74%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={state === 'unconfigured' ? 0.12 : 0.34} />
              <stop offset="22%" stopColor={keyColor} stopOpacity={state === 'unconfigured' ? 0.12 : 0.24} />
              <stop offset="68%" stopColor="var(--sarathi-surface)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="var(--sarathi-canvas)" stopOpacity="0.94" />
            </radialGradient>

            {/* Inner suspended lens fill */}
            <radialGradient id={innerGlassFillId} cx="36%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={state === 'unconfigured' ? 0.14 : 0.36} />
              <stop offset="32%" stopColor={keyColor} stopOpacity={state === 'unconfigured' ? 0.12 : 0.28} />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.06" />
            </radialGradient>

            {/* Internal bounce caustic */}
            <radialGradient id={causticId} cx="74%" cy="76%" r="54%">
              <stop offset="0%" stopColor={secondaryColor} stopOpacity={state === 'unconfigured' ? 0.12 : 0.4} />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0" />
            </radialGradient>

            {/* Metallic beveled rim gradient */}
            <linearGradient id={metalRimId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="32%" stopColor={keyColor} stopOpacity="0.85" />
              <stop offset="68%" stopColor={secondaryColor} stopOpacity="0.58" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.48" />
            </linearGradient>

            {/* Research crystal facet sheen */}
            <linearGradient id={prismFacetId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="50%" stopColor={keyColor} stopOpacity="0.45" />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.4" />
            </linearGradient>

            {/* Metallic chamfered spoke highlight */}
            <linearGradient id={spokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="55%" stopColor={keyColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.82" />
            </linearGradient>
          </defs>

          {/* Outward wave ripples during streaming or actual TTS playback */}
          {isActiveWave && (
            <>
              <circle
                cx="110"
                cy="110"
                r="82"
                stroke={keyColor}
                strokeOpacity="0.55"
                strokeWidth="1.5"
                className="sarathi-core-ripple"
              />
              <circle
                cx="110"
                cy="110"
                r="64"
                stroke={secondaryColor}
                strokeOpacity="0.42"
                strokeWidth="1.15"
                className="sarathi-core-ripple"
                style={{ animationDelay: '0.68s' }}
              />
            </>
          )}

          {/* Fine holographic dial reference rings */}
          <circle
            cx="110"
            cy="110"
            r="96"
            stroke={keyColor}
            strokeOpacity={state === 'unconfigured' ? 0.14 : 0.24}
            strokeWidth="0.9"
          />
          <circle
            cx="110"
            cy="110"
            r="79"
            stroke={secondaryColor}
            strokeOpacity={state === 'unconfigured' ? 0.1 : 0.2}
            strokeWidth="0.85"
            strokeDasharray="2 9"
          />

          {/* Fine precision graduation ticks (hero only) */}
          {size === 'hero' && (
            <g stroke={keyColor} strokeOpacity={state === 'unconfigured' ? 0.16 : 0.36} strokeWidth="1">
              <line x1="110" y1="11" x2="110" y2="20" />
              <line x1="110" y1="200" x2="110" y2="209" />
              <line x1="11" y1="110" x2="20" y2="110" />
              <line x1="200" y1="110" x2="209" y2="110" />
              <line x1="159.5" y1="24.2" x2="155" y2="32" />
              <line x1="65" y1="188" x2="60.5" y2="195.8" />
              <line x1="195.8" y1="60.5" x2="188" y2="65" />
              <line x1="32" y1="155" x2="24.2" y2="159.5" />
              <line x1="195.8" y1="159.5" x2="188" y2="155" />
              <line x1="32" y1="65" x2="24.2" y2="60.5" />
              <line x1="159.5" y1="195.8" x2="155" y2="188" />
              <line x1="65" y1="32" x2="60.5" y2="24.2" />
            </g>
          )}

          {/* Outer rotating orbital metallic arcs */}
          <g className={outerArcClass} opacity={modeOpacity}>
            <path
              d="M 110 14 A 96 96 0 0 1 198 72"
              stroke={`url(#${metalRimId})`}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M 110 206 A 96 96 0 0 1 22 148"
              stroke={secondaryColor}
              strokeOpacity="0.52"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <circle cx="110" cy="14" r="3" fill="#FFFFFF" opacity="0.92" />
          </g>

          {/* Inner counter-rotating precision arcs */}
          <g className={innerArcClass} opacity={modeOpacity}>
            <path
              d="M 166 54 A 79 79 0 0 1 171 159"
              stroke={secondaryColor}
              strokeOpacity="0.66"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M 54 166 A 79 79 0 0 1 49 61"
              stroke={keyColor}
              strokeOpacity="0.44"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>

          {/* Volumetric Liquid-Glass Nucleus Sphere */}
          <circle cx="110" cy="110" r="50" fill={`url(#${outerShellFillId})`} />
          <circle cx="110" cy="110" r="50" fill={`url(#${causticId})`} />
          <circle
            cx="110"
            cy="110"
            r="50"
            fill="none"
            stroke={`url(#${metalRimId})`}
            strokeOpacity={state === 'unconfigured' ? 0.36 : 0.85}
            strokeWidth="1.5"
          />
          <circle
            cx="110"
            cy="110"
            r="41"
            fill={`url(#${innerGlassFillId})`}
            stroke="#FFFFFF"
            strokeOpacity={state === 'unconfigured' ? 0.1 : 0.24}
            strokeWidth="0.75"
          />

          {/* Top-left curved softbox studio reflection */}
          <path
            d="M 75 90 A 42 42 0 0 1 125 69"
            stroke="#FFFFFF"
            strokeOpacity={state === 'unconfigured' ? 0.16 : 0.5}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <ellipse
            cx="88"
            cy="81"
            rx="9"
            ry="4"
            transform="rotate(-32 88 81)"
            fill="#FFFFFF"
            fillOpacity={state === 'unconfigured' ? 0.08 : 0.26}
          />

          {/* Suspended Luminous Metallic 8-Spoke Chakra */}
          <g
            stroke={`url(#${spokeGradId})`}
            strokeLinecap="round"
            opacity={state === 'unconfigured' ? 0.62 : 1}
            className={isProcessing ? 'sarathi-core-ring-active' : ''}
          >
            <circle cx="110" cy="110" r="30.5" strokeWidth="1.9" strokeOpacity="0.94" />
            <circle cx="110" cy="110" r="9.5" strokeWidth="1.9" strokeOpacity="0.98" />
            <circle cx="110" cy="110" r="3.4" fill="#FFFFFF" stroke="none" opacity="0.98" />
            <path
              d="M110 79.5V100.5M110 119.5V140.5M79.5 110H100.5M119.5 110H140.5M88.4 88.4L103.3 103.3M116.7 116.7L131.6 131.6M131.6 88.4L116.7 103.3M103.3 116.7L88.4 131.6"
              strokeWidth="1.75"
              strokeOpacity="0.94"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

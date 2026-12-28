import { useEffect, useRef } from 'react';

interface VoiceWaveformProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
}

const BAR_COUNT = 32;

export function VoiceWaveform({ analyser, isActive }: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isActive) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const binCount = analyser ? analyser.frequencyBinCount : BAR_COUNT;
    const freqData = new Uint8Array(binCount);
    const smoothed = new Float32Array(BAR_COUNT);
    let rafId = 0;
    let lastDrawTime = 0;

    function drawFrame(now: number) {
      if (!canvas || !ctx) return;

      // Throttle draws when prefers-reduced-motion is enabled
      if (reducedMotion && now - lastDrawTime < 250) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawTime = now;

      const dpr = window.devicePixelRatio || 1;
      const cssWidth = canvas.clientWidth || 220;
      const cssHeight = canvas.clientHeight || 28;
      const targetW = Math.floor(cssWidth * dpr);
      const targetH = Math.floor(cssHeight * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      if (analyser) {
        analyser.getByteFrequencyData(freqData);
      }

      const isDark = document.documentElement.classList.contains('dark');
      const rootStyles = getComputedStyle(document.documentElement);
      const gradient = ctx.createLinearGradient(0, cssHeight, 0, 0);
      if (isDark) {
        const success = rootStyles.getPropertyValue('--sarathi-success').trim() || '#35d49a';
        const modeAccent =
          rootStyles.getPropertyValue('--sarathi-teal').trim() ||
          rootStyles.getPropertyValue('--color-cyan-400').trim() ||
          '#20d9bf';
        gradient.addColorStop(0, success);
        gradient.addColorStop(1, modeAccent);
      } else {
        const success = rootStyles.getPropertyValue('--sarathi-success').trim() || '#047857';
        const modeAccent =
          rootStyles.getPropertyValue('--sarathi-teal').trim() ||
          rootStyles.getPropertyValue('--color-indigo-700').trim() ||
          '#0f766e';
        gradient.addColorStop(0, success);
        gradient.addColorStop(1, modeAccent);
      }
      ctx.fillStyle = gradient;

      const usableBins = Math.min(binCount, 36);
      const totalGap = (BAR_COUNT - 1) * 3;
      const barWidth = Math.max(2, (cssWidth - totalGap) / BAR_COUNT);
      const centerY = cssHeight / 2;

      for (let i = 0; i < BAR_COUNT; i += 1) {
        let level = 0.14;
        if (analyser) {
          const binIndex = Math.min(
            usableBins - 1,
            Math.floor((i / BAR_COUNT) * usableBins),
          );
          level = Math.max(0.1, freqData[binIndex] / 255);
        } else if (!reducedMotion) {
          level = 0.16 + 0.12 * Math.abs(Math.sin(now * 0.005 + i * 0.45));
        }

        smoothed[i] = smoothed[i] * 0.65 + level * 0.35;
        const barHeight = Math.max(4, smoothed[i] * (cssHeight - 4));
        const x = i * (barWidth + 3);
        const y = centerY - barHeight / 2;
        const radius = Math.min(barWidth / 2, 2);

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, radius);
        ctx.fill();
      }

      rafId = requestAnimationFrame(drawFrame);
    }

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [analyser, isActive]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live microphone frequency waveform"
      className="w-40 sm:w-56 h-7 shrink-0 block"
    />
  );
}

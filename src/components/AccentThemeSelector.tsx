import { useEffect, useRef, useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import type { AccentTheme } from '../types/sarathi';

export interface AccentThemeOption {
  id: AccentTheme;
  label: string;
  description: string;
  primaryHex: string;
  secondaryHex: string;
  swatchClass: string;
  secondaryClass: string;
  previewSurfaceClass: string;
  previewButtonClass: string;
  previewTextClass: string;
  previewBarClass: string;
  previewRingClass: string;
}

export const ACCENT_THEME_OPTIONS: AccentThemeOption[] = [
  {
    id: 'indigo',
    label: 'Indigo',
    description: 'Indigo & cyan (default)',
    primaryHex: '#4f46e5',
    secondaryHex: '#22d3ee',
    swatchClass: 'bg-[#4f46e5]',
    secondaryClass: 'bg-[#22d3ee]',
    previewSurfaceClass:
      'bg-[#eef2ff]/80 dark:bg-[#1e1b4b]/55 border-[#c7d2fe] dark:border-[#4f46e5]/40',
    previewButtonClass: 'bg-[#4338ca] text-white',
    previewTextClass: 'text-[#3730a3] dark:text-[#22d3ee]',
    previewBarClass: 'bg-gradient-to-r from-[#4f46e5] to-[#22d3ee]',
    previewRingClass: 'border-[#4f46e5] dark:border-[#22d3ee]',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    description: 'Emerald & teal',
    primaryHex: '#059669',
    secondaryHex: '#2dd4bf',
    swatchClass: 'bg-[#059669]',
    secondaryClass: 'bg-[#2dd4bf]',
    previewSurfaceClass:
      'bg-[#ecfdf5]/85 dark:bg-[#064e3b]/45 border-[#a7f3d0] dark:border-[#10b981]/40',
    previewButtonClass: 'bg-[#047857] text-white',
    previewTextClass: 'text-[#065f46] dark:text-[#2dd4bf]',
    previewBarClass: 'bg-gradient-to-r from-[#059669] to-[#2dd4bf]',
    previewRingClass: 'border-[#059669] dark:border-[#2dd4bf]',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    description: 'Blue & sky',
    primaryHex: '#2563eb',
    secondaryHex: '#38bdf8',
    swatchClass: 'bg-[#2563eb]',
    secondaryClass: 'bg-[#38bdf8]',
    previewSurfaceClass:
      'bg-[#eff6ff]/85 dark:bg-[#1e3a8a]/45 border-[#bfdbfe] dark:border-[#3b82f6]/40',
    previewButtonClass: 'bg-[#1d4ed8] text-white',
    previewTextClass: 'text-[#1e40af] dark:text-[#38bdf8]',
    previewBarClass: 'bg-gradient-to-r from-[#2563eb] to-[#38bdf8]',
    previewRingClass: 'border-[#2563eb] dark:border-[#38bdf8]',
  },
  {
    id: 'violet',
    label: 'Violet',
    description: 'Violet & fuchsia',
    primaryHex: '#7c3aed',
    secondaryHex: '#e879f9',
    swatchClass: 'bg-[#7c3aed]',
    secondaryClass: 'bg-[#e879f9]',
    previewSurfaceClass:
      'bg-[#f5f3ff]/85 dark:bg-[#4c1d95]/45 border-[#ddd6fe] dark:border-[#8b5cf6]/40',
    previewButtonClass: 'bg-[#6d28d9] text-white',
    previewTextClass: 'text-[#5b21b6] dark:text-[#e879f9]',
    previewBarClass: 'bg-gradient-to-r from-[#7c3aed] to-[#e879f9]',
    previewRingClass: 'border-[#7c3aed] dark:border-[#e879f9]',
  },
  {
    id: 'rose',
    label: 'Rose',
    description: 'Rose & pink',
    primaryHex: '#e11d48',
    secondaryHex: '#f472b6',
    swatchClass: 'bg-[#e11d48]',
    secondaryClass: 'bg-[#f472b6]',
    previewSurfaceClass:
      'bg-[#fff1f2]/85 dark:bg-[#881337]/45 border-[#fecdd3] dark:border-[#f43f5e]/40',
    previewButtonClass: 'bg-[#be123c] text-white',
    previewTextClass: 'text-[#9f1239] dark:text-[#f472b6]',
    previewBarClass: 'bg-gradient-to-r from-[#e11d48] to-[#f472b6]',
    previewRingClass: 'border-[#e11d48] dark:border-[#f472b6]',
  },
  {
    id: 'amber',
    label: 'Amber',
    description: 'Amber & orange',
    primaryHex: '#c25e08',
    secondaryHex: '#fb923c',
    swatchClass: 'bg-[#d97706]',
    secondaryClass: 'bg-[#fb923c]',
    previewSurfaceClass:
      'bg-[#fffbeb]/85 dark:bg-[#78350f]/45 border-[#fde68a] dark:border-[#f59e0b]/40',
    previewButtonClass: 'bg-[#a84807] text-white',
    previewTextClass: 'text-[#853606] dark:text-[#fb923c]',
    previewBarClass: 'bg-gradient-to-r from-[#d97706] to-[#fb923c]',
    previewRingClass: 'border-[#d97706] dark:border-[#fb923c]',
  },
];

export const VALID_ACCENT_THEMES = new Set<string>(ACCENT_THEME_OPTIONS.map((t) => t.id));

interface AccentThemeSelectorProps {
  accentTheme: AccentTheme;
  onChangeAccentTheme: (theme: AccentTheme) => void;
  align?: 'left' | 'right';
  orientation?: 'row' | 'column';
}

export function AccentThemeSelector({
  accentTheme,
  onChangeAccentTheme,
  align = 'right',
  orientation = 'row',
}: AccentThemeSelectorProps) {
  const [open, setOpen] = useState(false);
  const [hoveredTheme, setHoveredTheme] = useState<AccentTheme | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const current =
    ACCENT_THEME_OPTIONS.find((item) => item.id === accentTheme) ?? ACCENT_THEME_OPTIONS[0];
  const preview =
    ACCENT_THEME_OPTIONS.find((item) => item.id === (hoveredTheme ?? accentTheme)) ?? current;
  const isPreviewingDifferent = hoveredTheme !== null && hoveredTheme !== accentTheme;
  const isDefault = accentTheme === 'indigo';

  useEffect(() => {
    if (!open) {
      setHoveredTheme(null);
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center gap-1.5 shrink-0 ${
        orientation === 'column' ? 'flex-col' : 'flex-row'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Accent color theme: ${current.label}. Click to customize.`}
        title={`Accent color: ${current.label}`}
        className="relative p-2 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer"
      >
        <Palette className="w-4 h-4 text-indigo-700 dark:text-cyan-400" />
        <span
          aria-hidden="true"
          className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ring-1 ring-white dark:ring-slate-900 ${current.swatchClass}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose accent color theme"
          onMouseLeave={() => setHoveredTheme(null)}
          className={`sarathi-dialog-enter absolute bottom-full mb-2 z-50 w-56 bg-white dark:bg-[#0A111D] border border-slate-200 dark:border-[rgba(142,185,221,0.18)] rounded-xl shadow-xl p-3 space-y-2.5 ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Accent Theme
              </span>
              <span className="text-[11px] font-medium text-indigo-700 dark:text-cyan-400">
                {current.label}
              </span>
            </div>

            {/* Live Preview Card */}
            <div
              aria-live="polite"
              className={`rounded-lg border p-2.5 space-y-2 transition-colors ${preview.previewSurfaceClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {preview.label}
                </span>
                <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 shrink-0">
                  {isPreviewingDifferent ? 'Preview' : 'Active'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-full ring-1 ring-black/10 dark:ring-white/20 shrink-0 ${preview.swatchClass}`}
                  />
                  <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300">
                    {preview.primaryHex}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-full ring-1 ring-black/10 dark:ring-white/20 shrink-0 ${preview.secondaryClass}`}
                  />
                  <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300">
                    {preview.secondaryHex}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-medium ${preview.previewButtonClass}`}
                >
                  Button
                </span>
                <span className={`text-[10px] font-semibold ${preview.previewTextClass}`}>
                  Secondary hue
                </span>
              </div>

              <div className={`h-1.5 w-full rounded-full ${preview.previewBarClass}`} />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {ACCENT_THEME_OPTIONS.map((option) => {
                const isSelected = option.id === accentTheme;
                const isHovered = option.id === hoveredTheme;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onMouseEnter={() => setHoveredTheme(option.id)}
                    onFocus={() => setHoveredTheme(option.id)}
                    onBlur={() => setHoveredTheme(null)}
                    onClick={() => {
                      onChangeAccentTheme(option.id);
                      setOpen(false);
                    }}
                    title={option.description}
                    className={`flex flex-col items-center gap-1.5 px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-400 dark:border-cyan-400/70 text-indigo-950 dark:text-slate-100'
                        : isHovered
                          ? `bg-slate-100/80 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 ${option.previewRingClass}`
                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-transparent hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`relative w-6 h-6 rounded-full flex items-center justify-center ring-1 ring-black/10 dark:ring-white/15 ${option.swatchClass}`}
                    >
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-white" strokeWidth={2.75} />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full ring-1 ring-white/40 ${option.secondaryClass}`}
                        />
                      )}
                    </span>
                    <span className="truncate max-w-full">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
      )}

      <button
        type="button"
        disabled={isDefault}
        onClick={() => onChangeAccentTheme('indigo')}
        aria-label={
          isDefault
            ? 'Accent theme is already default Indigo'
            : 'Reset accent theme to default Indigo'
        }
        title={isDefault ? 'Using default Indigo palette' : 'Reset to default Indigo'}
        className={`p-2 rounded-lg border transition-colors ${
          isDefault
            ? 'text-slate-400 dark:text-slate-600 bg-slate-100/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70 cursor-not-allowed'
            : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900/90 hover:bg-slate-200 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 cursor-pointer'
        }`}
      >
        <RotateCcw className="w-4 h-4" />
      </button>
    </div>
  );
}

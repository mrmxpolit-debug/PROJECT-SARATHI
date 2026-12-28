import { useEffect, useState } from 'react';
import { Command, Search, X } from 'lucide-react';
import { ACCENT_THEME_OPTIONS } from './AccentThemeSelector';
import { SARATHI_CAPABILITIES } from '../data/projectBaseline';
import type { AccentTheme, SarathiMode, WorkspaceView } from '../types/sarathi';

interface CommandAction {
  id: string;
  label: string;
  category: string;
  searchKeywords?: string;
  perform: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onSwitchMode: (mode: SarathiMode) => void;
  onToggleTheme: () => void;
  onChangeAccentTheme: (accent: AccentTheme) => void;
  onToggleContextPanel: () => void;
  onNewSession: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onNavigate,
  onSwitchMode,
  onToggleTheme,
  onChangeAccentTheme,
  onToggleContextPanel,
  onNewSession,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const baseActions: CommandAction[] = [
    {
      id: 'nav-companion',
      label: 'Open Companion Workspace',
      category: 'Navigation',
      perform: () => onNavigate('companion'),
    },
    {
      id: 'nav-capabilities',
      label: 'Open SĀRATHI Capability Coverage (SAR-CAP-001)',
      category: 'Navigation',
      perform: () => onNavigate('capabilities'),
    },
    {
      id: 'nav-gate0',
      label: 'Open Gate 0 & Source Documents',
      category: 'Navigation',
      perform: () => onNavigate('gate0'),
    },
    {
      id: 'nav-roadmap',
      label: 'Open Roadmap & Quality Attributes',
      category: 'Navigation',
      perform: () => onNavigate('roadmap'),
    },
    {
      id: 'nav-governance',
      label: 'Open Privacy & Policy Controls',
      category: 'Navigation',
      perform: () => onNavigate('governance'),
    },
    {
      id: 'mode-companion',
      label: 'Switch to Companion Mode',
      category: 'Modes',
      perform: () => {
        onNavigate('companion');
        onSwitchMode('companion');
      },
    },
    {
      id: 'mode-operator',
      label: 'Switch to Operator Mode',
      category: 'Modes',
      perform: () => {
        onNavigate('companion');
        onSwitchMode('operator');
      },
    },
    {
      id: 'mode-research',
      label: 'Switch to Research Mode',
      category: 'Modes',
      perform: () => {
        onNavigate('companion');
        onSwitchMode('research');
      },
    },
    {
      id: 'toggle-context-panel',
      label: 'Toggle Contextual Session Rail',
      category: 'Workspace',
      perform: onToggleContextPanel,
    },
    {
      id: 'toggle-theme',
      label: 'Toggle Dark / Light Theme',
      category: 'Appearance',
      perform: onToggleTheme,
    },
    ...ACCENT_THEME_OPTIONS.map((option) => ({
      id: `accent-${option.id}`,
      label: `Set Accent Color: ${option.label}`,
      category: 'Appearance',
      searchKeywords: `accent theme color palette ${option.description}`,
      perform: () => onChangeAccentTheme(option.id),
    })),
    {
      id: 'new-session',
      label: 'Clear & Start New Ephemeral Session',
      category: 'Session',
      perform: onNewSession,
    },
  ];

  const capabilityActions: CommandAction[] = SARATHI_CAPABILITIES.map((cap) => ({
    id: `cap-${cap.id}`,
    label: `${cap.id}: ${cap.title}`,
    category: `Capability · ${cap.implementationStatus}`,
    searchKeywords: `${cap.category} ${cap.mode} ${cap.description}`,
    perform: () => onNavigate('capabilities'),
  }));

  const trimmed = query.trim().toLowerCase();
  const pool = trimmed ? [...baseActions, ...capabilityActions] : baseActions;
  const filtered = pool.filter((a) => {
    if (!trimmed) return true;
    return (
      a.label.toLowerCase().includes(trimmed) ||
      a.category.toLowerCase().includes(trimmed) ||
      (a.searchKeywords?.toLowerCase().includes(trimmed) ?? false)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, switch mode, or search CAP-01–CAP-16..."
            aria-label="Search commands and capabilities"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching commands or capabilities found.
            </li>
          ) : (
            filtered.slice(0, 14).map((action) => (
              <li key={action.id}>
                <button
                  type="button"
                  onClick={() => {
                    action.perform();
                    onClose();
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                    {action.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                    {action.category}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#090E1A] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" />
            <span>K to toggle · Type to search CAP-01–CAP-16</span>
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}

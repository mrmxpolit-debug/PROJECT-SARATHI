import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { SARATHI_CAPABILITIES } from '../data/projectBaseline';
import type {
  CapabilityCategory,
  CapabilityPriority,
  CapabilityStatus,
} from '../types/sarathi';

const CATEGORIES: Array<'All' | CapabilityCategory> = [
  'All',
  'Companion and conversation',
  'Personality and personalisation',
  'Voice and audio',
  'Visual presence',
  'Session and long-term memory',
  'Intelligence and orchestration',
  'Specialist capabilities',
  'Operator and computer interaction',
  'Automation and workflows',
  'Research and knowledge',
  'Files and documents',
  'Personal dashboard',
  'Cross-platform continuity',
  'Security and privacy',
  'Integrations and extensibility',
  'Accessibility and reliability',
];

const MODES: Array<'All' | 'Companion' | 'Operator' | 'Research' | 'Shared'> = [
  'All',
  'Companion',
  'Operator',
  'Research',
  'Shared',
];

const PLATFORMS = ['All', 'Web Prototype', 'Desktop Target', 'Mobile Target', 'FastAPI Target'];

const STATUS_FILTERS: Array<'All' | CapabilityStatus> = [
  'All',
  'Verified',
  'Implemented',
  'Experimental',
  'Planned',
  'Blocked',
];

const PRIORITY_FILTERS: Array<'All' | CapabilityPriority> = [
  'All',
  'Critical',
  'High',
  'Medium',
  'Later',
];

function getStatusTextClass(status: CapabilityStatus): string {
  switch (status) {
    case 'Verified':
    case 'Implemented':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Experimental':
      return 'text-amber-700 dark:text-amber-300';
    case 'Blocked':
      return 'text-red-700 dark:text-red-400';
    case 'Planned':
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function CapabilityCoverageView() {
  const [categoryFilter, setCategoryFilter] = useState<'All' | CapabilityCategory>('All');
  const [modeFilter, setModeFilter] = useState<
    'All' | 'Companion' | 'Operator' | 'Research' | 'Shared'
  >('All');
  const [platformFilter, setPlatformFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | CapabilityStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | CapabilityPriority>('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(SARATHI_CAPABILITIES[0]?.id ?? null);

  const filtered = SARATHI_CAPABILITIES.filter((entry) => {
    if (categoryFilter !== 'All' && entry.category !== categoryFilter) return false;
    if (modeFilter !== 'All' && entry.mode !== modeFilter) return false;
    if (platformFilter !== 'All' && !entry.platforms.includes(platformFilter)) return false;
    if (statusFilter !== 'All' && entry.implementationStatus !== statusFilter) return false;
    if (priorityFilter !== 'All' && entry.priority !== priorityFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.id.toLowerCase().includes(q) ||
      entry.title.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      entry.dependencies.toLowerCase().includes(q) ||
      entry.evidence.toLowerCase().includes(q)
    );
  });

  const verifiedCount = SARATHI_CAPABILITIES.filter((e) => e.implementationStatus === 'Verified').length;
  const implementedCount = SARATHI_CAPABILITIES.filter((e) => e.implementationStatus === 'Implemented').length;
  const experimentalCount = SARATHI_CAPABILITIES.filter((e) => e.implementationStatus === 'Experimental').length;
  const plannedCount = SARATHI_CAPABILITIES.filter((e) => e.implementationStatus === 'Planned').length;
  const blockedCount = SARATHI_CAPABILITIES.filter((e) => e.implementationStatus === 'Blocked').length;

  const prototypeActiveCount = verifiedCount + implementedCount + experimentalCount;
  const prototypePercent = Math.round((prototypeActiveCount / SARATHI_CAPABILITIES.length) * 100);
  const verifiedPercent = Math.round((verifiedCount / SARATHI_CAPABILITIES.length) * 100);

  const hasActiveFilters =
    categoryFilter !== 'All' ||
    modeFilter !== 'All' ||
    platformFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    query.trim().length > 0;

  function handleResetFilters() {
    setCategoryFilter('All');
    setModeFilter('All');
    setPlatformFilter('All');
    setStatusFilter('All');
    setPriorityFilter('All');
    setQuery('');
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)]">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-[#9AAEC5]">
            SAR-CAP-001 · Native Capability Coverage & Delivery Evidence
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-[#F2F6FC] mt-1">
            SĀRATHI Capability Coverage
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AAEC5] mt-2 max-w-2xl leading-relaxed">
            Unified capability taxonomy spanning all 16 SĀRATHI modules (CAP-01 to CAP-16). Every
            entry records verified implementation status, security safeguards, dependencies, and
            honest separation between active M0–M5 web prototype behavior and canonical M6–M14 targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-[#9AAEC5] shrink-0">
          <div>
            <div className="text-slate-500 dark:text-[#9AAEC5]">Verified</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {verifiedCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-[#9AAEC5]">Implemented</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {implementedCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-[#9AAEC5]">Experimental</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-300">
              {experimentalCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-[#9AAEC5]">Planned</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-[#F2F6FC]">
              {plannedCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-[#9AAEC5]">Blocked</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-red-700 dark:text-red-400">
              {blockedCount}
            </div>
          </div>
        </div>
      </section>

      {/* Honest Coverage Meter */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Web Prototype Active Coverage (Verified + Implemented + Experimental)
            </span>
            <span className="font-mono tabular-nums font-semibold text-indigo-700 dark:text-cyan-400">
              {prototypeActiveCount} / {SARATHI_CAPABILITIES.length} ({prototypePercent}%)
            </span>
          </div>
          <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 dark:bg-cyan-500 transition-all"
              style={{ width: `${prototypePercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-[#9AAEC5]">
            Includes ephemeral M0–M5 web prototype features; does not imply production PostgreSQL or native OS execution readiness.
          </p>
        </div>

        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Automated Security-Verified Modules
            </span>
            <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
              {verifiedCount} / {SARATHI_CAPABILITIES.length} ({verifiedPercent}%)
            </span>
          </div>
          <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
              style={{ width: `${verifiedPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-[#9AAEC5]">
            Counted as Verified only when backed by automated security regression assertions in tests/security.test.ts.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter capabilities by mode"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl"
          >
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={modeFilter === mode}
                onClick={() => setModeFilter(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  modeFilter === mode
                    ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search capabilities, IDs, evidence..."
              aria-label="Search Sārathi capabilities"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-[#101A29]/85 text-slate-900 dark:text-[#F2F6FC] border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-slate-600 dark:text-[#9AAEC5] flex items-center gap-2">
            <span>Category</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | CapabilityCategory)}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-[#F2F6FC] focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-[#9AAEC5] flex items-center gap-2">
            <span>Platform</span>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-[#F2F6FC] focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-[#9AAEC5] flex items-center gap-2">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | CapabilityStatus)}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-[#F2F6FC] focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-[#9AAEC5] flex items-center gap-2">
            <span>Priority</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | CapabilityPriority)}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-[#F2F6FC] focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            >
              {PRIORITY_FILTERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Capability Coverage Table */}
      <section className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                <th className="py-3 px-4 w-10" />
                <th className="py-3 px-4 w-24">ID</th>
                <th className="py-3 px-4 w-48">Category</th>
                <th className="py-3 px-4">Capability</th>
                <th className="py-3 px-4 w-28">Mode</th>
                <th className="py-3 px-4 w-24">Priority</th>
                <th className="py-3 px-4 w-28">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-slate-500 dark:text-[#9AAEC5]">
                    No capabilities match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const isExpanded = expandedId === entry.id;
                  return (
                    <Fragment key={entry.id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-indigo-700 dark:text-cyan-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs font-medium text-slate-700 dark:text-slate-300">
                          {entry.id}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-[#9AAEC5]">
                          {entry.category}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#F2F6FC]">
                          {entry.title}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {entry.mode}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {entry.priority}
                        </td>
                        <td
                          className={`py-3 px-4 text-xs font-medium ${getStatusTextClass(
                            entry.implementationStatus,
                          )}`}
                        >
                          {entry.implementationStatus}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/60 dark:bg-[#0A111D]/70">
                          <td colSpan={7} className="px-6 py-4">
                            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-xs">
                              <div className="md:col-span-2">
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Capability Scope
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.description}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Target & Prototype Platforms
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.platforms.join(' · ')}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Dependencies
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.dependencies}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Security & Safeguard Requirements
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.securityRequirements}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Acceptance Criteria
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.acceptanceCriteria}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Recorded Verification Evidence
                                </dt>
                                <dd className="font-mono text-indigo-700 dark:text-cyan-400 mt-0.5 leading-relaxed">
                                  {entry.evidence}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Boundary Notes
                                </dt>
                                <dd className="text-slate-600 dark:text-[#9AAEC5] mt-0.5 leading-relaxed">
                                  {entry.notes}
                                </dd>
                              </div>
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

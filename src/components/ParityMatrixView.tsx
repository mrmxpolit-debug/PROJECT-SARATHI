import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { FEATURE_PARITY_MATRIX } from '../data/projectBaseline';
import type { ParityPriority, ParitySource, ParityStatus } from '../types/sarathi';

const SOURCES: Array<'All' | ParitySource> = [
  'All',
  'Stonic AI',
  'Microsoft JARVIS',
  'Replika',
  'Operator / Computer Use',
  'SĀRATHI Integrated',
];

const STATUS_FILTERS: Array<'All' | ParityStatus> = [
  'All',
  'Implemented',
  'Experimental',
  'Planned',
  'Blocked',
  'Verified',
];

const PRIORITY_FILTERS: Array<'All' | ParityPriority> = [
  'All',
  'Critical',
  'High',
  'Medium',
  'Later',
];

export function ParityMatrixView() {
  const [sourceFilter, setSourceFilter] = useState<'All' | ParitySource>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ParityStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | ParityPriority>('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(FEATURE_PARITY_MATRIX[0]?.id ?? null);

  const filtered = FEATURE_PARITY_MATRIX.filter((entry) => {
    if (sourceFilter !== 'All' && entry.source !== sourceFilter) return false;
    if (statusFilter !== 'All' && entry.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && entry.priority !== priorityFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.id.toLowerCase().includes(q) ||
      entry.referenceFeature.toLowerCase().includes(q) ||
      entry.sarathiEquivalent.toLowerCase().includes(q) ||
      entry.dependencies.toLowerCase().includes(q) ||
      entry.traceability.toLowerCase().includes(q)
    );
  });

  const implementedCount = FEATURE_PARITY_MATRIX.filter((e) => e.status === 'Implemented').length;
  const experimentalCount = FEATURE_PARITY_MATRIX.filter((e) => e.status === 'Experimental').length;
  const plannedCount = FEATURE_PARITY_MATRIX.filter((e) => e.status === 'Planned').length;
  const blockedCount = FEATURE_PARITY_MATRIX.filter((e) => e.status === 'Blocked').length;

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            SAR-PARITY-001 · Phase 1 Integration Scope
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 mt-1">
            Four-Reference Feature Parity Matrix
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed">
            Maps publicly documented capabilities from Stonic AI, Microsoft JARVIS, Replika, and
            OpenAI Operator / Computer Use into one governed SĀRATHI specification with calibrated
            delivery statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400 shrink-0">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Implemented</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {implementedCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Experimental</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-300">
              {experimentalCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Planned</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {plannedCount}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Blocked</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-red-700 dark:text-red-400">
              {blockedCount}
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
          {SOURCES.map((source) => (
            <button
              key={source}
              type="button"
              onClick={() => setSourceFilter(source)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceFilter === source
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {source}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | ParityStatus)}
                className="bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
              >
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <span>Priority</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'All' | ParityPriority)}
                className="bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
              >
                {PRIORITY_FILTERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search capabilities, IDs, rules..."
              aria-label="Search feature parity matrix"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-[#0D1322] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
          </div>
        </div>
      </section>

      {/* Matrix Table */}
      <section className="bg-white dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090F1D] text-xs font-medium text-slate-600 dark:text-slate-400">
                <th className="py-3 px-4 w-10" />
                <th className="py-3 px-4 w-24">ID</th>
                <th className="py-3 px-4 w-44">Reference Source</th>
                <th className="py-3 px-4">Reference Feature</th>
                <th className="py-3 px-4 w-28">Mode</th>
                <th className="py-3 px-4 w-24">Priority</th>
                <th className="py-3 px-4 w-28">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-slate-500 dark:text-slate-400">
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
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                          {entry.source}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {entry.referenceFeature}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {entry.mode}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {entry.priority}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span
                            className={
                              entry.status === 'Implemented' || entry.status === 'Verified'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : entry.status === 'Experimental'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : entry.status === 'Blocked'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/60 dark:bg-[#090E1B]">
                          <td colSpan={7} className="px-6 py-4">
                            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-xs">
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  SĀRATHI Equivalent
                                </dt>
                                <dd className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {entry.sarathiEquivalent}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Target Platforms
                                </dt>
                                <dd className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {entry.platform}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Dependencies
                                </dt>
                                <dd className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {entry.dependencies}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Security & Safeguard Requirements
                                </dt>
                                <dd className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {entry.securityRequirements}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Acceptance Criteria
                                </dt>
                                <dd className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                  {entry.acceptanceCriteria}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                                  Governance & Audit Traceability
                                </dt>
                                <dd className="font-mono text-indigo-700 dark:text-cyan-400 mt-0.5 leading-relaxed">
                                  {entry.traceability}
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

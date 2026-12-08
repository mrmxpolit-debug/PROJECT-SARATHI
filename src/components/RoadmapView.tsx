import { useState } from 'react';
import {
  ARCHITECTURE_DECISIONS,
  MILESTONES,
  TARGET_PLATFORMS,
} from '../data/projectBaseline';

export function RoadmapView() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'Open' | 'Active Slice' | 'Planned'>(
    'all',
  );

  const visibleMilestones =
    statusFilter === 'all'
      ? MILESTONES
      : MILESTONES.filter((m) => m.status === statusFilter);

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-10">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Delivery Sequence · Phase 0–16 Planning Scope
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
            Roadmap & Platform Targets
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Milestones advance strictly on verifiable evidence: approved decisions, reproducible
            builds, and automated test results. Only the Web M2 first slice is currently active.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-auto">
          {(['all', 'Active Slice', 'Open', 'Planned'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === filter
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {filter === 'all' ? 'All Milestones' : filter}
            </button>
          ))}
        </div>
      </section>

      {/* Milestones Grid */}
      <section aria-labelledby="milestones-heading" className="space-y-4">
        <h2 id="milestones-heading" className="text-lg font-semibold text-slate-900">
          01. Immediate Milestones (M0 – M4)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleMilestones.map((ms) => (
            <article
              key={ms.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-600 mb-2">
                  <span className="font-mono font-medium text-indigo-900">{ms.id}</span>
                  <span
                    className={
                      ms.status === 'Active Slice'
                        ? 'font-medium text-emerald-700'
                        : ms.status === 'Open'
                          ? 'font-medium text-amber-700'
                          : 'text-slate-500'
                    }
                  >
                    {ms.status}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{ms.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{ms.summary}</p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {ms.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Exit evidence: </span>
                {ms.exitEvidence}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Architecture Decisions + Platform Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            02. Architecture Decision Matrix
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Domain</th>
                  <th className="py-3 px-4">Current Record</th>
                  <th className="py-3 px-4">Open Questions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {ARCHITECTURE_DECISIONS.map((row) => (
                  <tr key={row.area}>
                    <td className="py-3 px-4 font-medium text-slate-900 align-top">
                      {row.area}
                    </td>
                    <td className="py-3 px-4 text-slate-700 align-top">{row.currentRecord}</td>
                    <td className="py-3 px-4 text-slate-600 align-top">{row.openQuestions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            03. Intended Platform Scope
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {TARGET_PLATFORMS.map((platform) => (
              <div key={platform.name} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900">{platform.name}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{platform.notes}</div>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    platform.status === 'Active Prototype' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {platform.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

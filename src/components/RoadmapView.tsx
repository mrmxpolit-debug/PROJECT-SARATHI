import { useState } from 'react';
import {
  ARCHITECTURE_DECISIONS,
  MILESTONES,
  MODE_CAPABILITIES,
  NFR_QUALITY_ATTRIBUTES,
  PLATFORM_READINESS_MATRIX,
  TARGET_PLATFORMS,
  WORKSTREAM_G_TARGETS,
} from '../data/projectBaseline';

export function RoadmapView() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'Closed' | 'Open' | 'Active Slice' | 'Planned'>(
    'all',
  );

  const visibleMilestones =
    statusFilter === 'all'
      ? MILESTONES
      : MILESTONES.filter((m) => m.status === statusFilter);

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-10">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)]">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-[#9AAEC5]">
            Delivery Sequence · Phase 0–16 Planning Scope
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-[#F2F6FC] mt-1">
            Roadmap & Platform Targets
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AAEC5] mt-2 max-w-2xl leading-relaxed">
            Milestones advance strictly on verifiable evidence: approved decisions, reproducible
            builds, and automated test results. Only the AI Studio Web prototype is active here.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl shrink-0 self-start md:self-auto">
          {(['all', 'Closed', 'Active Slice', 'Open', 'Planned'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === filter
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {filter === 'all' ? 'All Milestones' : filter}
            </button>
          ))}
        </div>
      </section>

      {/* Milestones Grid */}
      <section aria-labelledby="milestones-heading" className="space-y-4">
        <h2 id="milestones-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
          01. Delivery Milestones (M0 – M14)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleMilestones.map((ms) => (
            <article
              key={ms.id}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-[#9AAEC5] mb-2">
                  <span className="font-mono font-medium text-indigo-800 dark:text-cyan-400">
                    {ms.id}
                  </span>
                  <span
                    className={
                      ms.status === 'Active Slice' || ms.status === 'Closed'
                        ? 'font-medium text-emerald-700 dark:text-emerald-400'
                        : ms.status === 'Open'
                          ? 'font-medium text-amber-700 dark:text-amber-300'
                          : 'text-slate-500 dark:text-[#9AAEC5]'
                    }
                  >
                    {ms.status}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-[#F2F6FC]">
                  {ms.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-[#9AAEC5] mt-1.5 leading-relaxed">
                  {ms.summary}
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {ms.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[rgba(142,185,221,0.16)] text-xs text-slate-600 dark:text-[#9AAEC5]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Exit evidence:{' '}
                </span>
                {ms.exitEvidence}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Architecture Decisions + Platform Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            02. Architecture Decision Matrix
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                  <th className="py-3 px-4">Domain</th>
                  <th className="py-3 px-4">Current Record</th>
                  <th className="py-3 px-4">Open Questions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
                {ARCHITECTURE_DECISIONS.map((row) => (
                  <tr key={row.area}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#F2F6FC] align-top">
                      {row.area}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 align-top">
                      {row.currentRecord}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-[#9AAEC5] align-top">
                      {row.openQuestions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            03. Intended Platform Scope
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)]">
            {TARGET_PLATFORMS.map((platform) => (
              <div key={platform.name} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-[#F2F6FC]">
                    {platform.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-[#9AAEC5] mt-0.5">
                    {platform.notes}
                  </div>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    platform.status === 'Active Prototype'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-[#9AAEC5]'
                  }`}
                >
                  {platform.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modes Matrix (SAR-MASTER-VISION-001) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            04. Shared Capabilities Across Modes (SAR-MASTER-VISION-001)
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#9AAEC5] mt-1">
            Draft for founder discussion · Separates Companion rapport from Operator action authority
          </p>
        </div>
        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                  <th className="py-3 px-4">Capability</th>
                  <th className="py-3 px-4">Companion</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4">Research</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
                {MODE_CAPABILITIES.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#F2F6FC]">
                      {row.capability}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {row.companion}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {row.operator}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {row.research}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Non-Functional Requirements & Workstream G */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            05. Non-Functional Quality Attributes
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)]">
            {NFR_QUALITY_ATTRIBUTES.map((nfr) => (
              <div key={nfr.attribute} className="p-3.5 flex flex-col sm:flex-row sm:gap-4">
                <span className="text-xs font-semibold text-slate-900 dark:text-cyan-300 sm:w-32 shrink-0">
                  {nfr.attribute}
                </span>
                <span className="text-xs text-slate-600 dark:text-[#9AAEC5] leading-relaxed">
                  {nfr.principle}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            06. Measurable Targets (Workstream G)
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-5">
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
              {WORKSTREAM_G_TARGETS.map((target) => (
                <li key={target}>{target}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* M4 Verification Matrix */}
      <section aria-labelledby="m4-matrix-heading" className="space-y-4">
        <div>
          <h2 id="m4-matrix-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            07. Cross-Platform &amp; Verification Readiness Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#9AAEC5] mt-1">
            Portability rule: platform support is only marked verified once built and tested on its target runtime.
          </p>
        </div>

        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                  <th className="py-3 px-4 w-52">Platform Target</th>
                  <th className="py-3 px-4 w-36">Web Prototype</th>
                  <th className="py-3 px-4 w-40">Canonical Target</th>
                  <th className="py-3 px-4">Verification Evidence</th>
                  <th className="py-3 px-4">Next Step / Blocker</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
                {PLATFORM_READINESS_MATRIX.map((row) => (
                  <tr key={row.platform}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#F2F6FC] align-top">
                      {row.platform}
                    </td>
                    <td
                      className={`py-3 px-4 font-medium align-top ${
                        row.prototypeState.includes('Verified')
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-[#9AAEC5]'
                      }`}
                    >
                      {row.prototypeState}
                    </td>
                    <td className="py-3 px-4 text-amber-700 dark:text-amber-300 font-medium align-top">
                      {row.canonicalState}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 align-top">
                      {row.verificationEvidence}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-[#9AAEC5] align-top">
                      {row.blockerOrNextStep}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

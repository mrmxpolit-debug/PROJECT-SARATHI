import { useState } from 'react';
import { CheckCircle2, Circle, FileText, Search } from 'lucide-react';
import { FOUNDER_DECISIONS, GATE_ZERO_ITEMS } from '../data/projectBaseline';
import type { RepoDoc } from '../types/sarathi';

interface GateAuditViewProps {
  docs: RepoDoc[];
  docsLoading: boolean;
  checkedStartIds: string[];
  onToggleStartId: (id: string) => void;
}

export function GateAuditView({
  docs,
  docsLoading,
  checkedStartIds,
  onToggleStartId,
}: GateAuditViewProps) {
  const [selectedDocId, setSelectedDocId] = useState<string>('audit');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGateItems = GATE_ZERO_ITEMS.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.id.toLowerCase().includes(q) ||
      item.requirement.toLowerCase().includes(q) ||
      item.evidenceNeeded.toLowerCase().includes(q)
    );
  });

  const activeDoc = docs.find((d) => d.id === selectedDocId) ?? docs[0];

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-10">
      {/* Header Summary */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)]">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-[#9AAEC5]">
            Audit Baseline · 08 December 2026 · SAR-DOC-001 & SAR-DOC-002
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-[#F2F6FC] mt-1">
            Gate 0 & Repository Audit
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AAEC5] mt-2 max-w-2xl leading-relaxed">
            Gate 0 and M5 closed on 1 January 2027 under SAR-G0-R1. The founder accepted
            the missing historical records for this scope. Local review marks do not change
            the approval record. M6 is authorized for synthetic development only.
          </p>
        </div>

        <div className="text-left md:text-right shrink-0">
          <div className="text-xs text-slate-500 dark:text-[#9AAEC5]">Local Review Progress</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-cyan-300 mt-0.5">
            {checkedStartIds.length} / {GATE_ZERO_ITEMS.length}
          </div>
        </div>
      </section>

      {/* Gate 0 Table */}
      <section aria-labelledby="gate0-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 id="gate0-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            01. Gate 0 Pre-Implementation Checklist
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter requirements..."
              aria-label="Filter Gate 0 requirements"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-[#101A29]/85 text-slate-900 dark:text-[#F2F6FC] border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:border-indigo-600 dark:focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                  <th className="py-3 px-4 w-12">Check</th>
                  <th className="py-3 px-4 w-28">ID</th>
                  <th className="py-3 px-4">Requirement</th>
                  <th className="py-3 px-4">Evidence Needed</th>
                  <th className="py-3 px-4 w-52">Recorded Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-sm">
                {filteredGateItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 px-4 text-center text-slate-500 dark:text-[#9AAEC5]">
                      No Gate 0 requirements match "{searchQuery}".
                    </td>
                  </tr>
                ) : (
                  filteredGateItems.map((item) => {
                    const isChecked = checkedStartIds.includes(item.id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 align-top">
                          <button
                            type="button"
                            onClick={() => onToggleStartId(item.id)}
                            aria-label={`Toggle review mark for ${item.id}`}
                            className="text-slate-400 hover:text-indigo-700 dark:hover:text-cyan-400 cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 align-top font-mono tabular-nums text-xs font-medium text-slate-700 dark:text-slate-300">
                          {item.id}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-900 dark:text-[#F2F6FC] font-medium">
                          {item.requirement}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-600 dark:text-[#9AAEC5]">
                          {item.evidenceNeeded}
                        </td>
                        <td className="py-3 px-4 align-top text-xs text-slate-700 dark:text-slate-300">
                          {item.recordedStatus}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Live Repository Documentation Reader */}
      <section aria-labelledby="repo-docs-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 id="repo-docs-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            02. Source Repository Documents
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl">
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  (activeDoc?.id ?? selectedDocId) === doc.id
                    ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#9AAEC5] hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {doc.path}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-6">
          {docsLoading ? (
            <div className="space-y-3">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3 animate-pulse" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-full animate-pulse" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/70 rounded w-5/6 animate-pulse" />
            </div>
          ) : activeDoc ? (
            <div>
              <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] text-xs text-slate-600 dark:text-[#9AAEC5]">
                <FileText className="w-4 h-4 text-slate-500 dark:text-cyan-400" />
                <span className="font-semibold text-slate-900 dark:text-[#F2F6FC]">
                  {activeDoc.title}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeDoc.path}</span>
              </div>
              <pre className="text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[520px] overflow-y-auto">
                {activeDoc.content}
              </pre>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-[#9AAEC5]">
              No repository documentation loaded.
            </p>
          )}
        </div>
      </section>

      {/* M0 Founder & Architecture Decision Log */}
      <section aria-labelledby="adr-log-heading" className="space-y-4">
        <div>
          <h2 id="adr-log-heading" className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            03. Architecture &amp; Founder Decision Log (M0 ADRs)
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#9AAEC5] mt-1">
            Tracks START-006 open questions and separates prototype enforcement from canonical architecture decisions.
          </p>
        </div>

        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                  <th className="py-3 px-4 w-24">ADR ID</th>
                  <th className="py-3 px-4 w-52">Topic</th>
                  <th className="py-3 px-4">Options &amp; Scope</th>
                  <th className="py-3 px-4">Recorded Disposition</th>
                  <th className="py-3 px-4 w-36">Owner</th>
                  <th className="py-3 px-4 w-40">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
                {FOUNDER_DECISIONS.map((adr) => (
                  <tr key={adr.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 align-top font-mono tabular-nums text-xs font-medium text-indigo-800 dark:text-cyan-400">
                      {adr.id}
                    </td>
                    <td className="py-3 px-4 align-top font-medium text-slate-900 dark:text-[#F2F6FC]">
                      {adr.topic}
                    </td>
                    <td className="py-3 px-4 align-top text-slate-600 dark:text-[#9AAEC5]">
                      {adr.options}
                    </td>
                    <td className="py-3 px-4 align-top text-slate-700 dark:text-slate-300">
                      {adr.recordedDisposition}
                    </td>
                    <td className="py-3 px-4 align-top text-xs text-slate-600 dark:text-[#9AAEC5]">
                      {adr.owner}
                    </td>
                    <td
                      className={`py-3 px-4 align-top text-xs font-medium whitespace-nowrap ${
                        adr.status === 'Open Decision'
                          ? 'text-amber-700 dark:text-amber-300'
                          : adr.status === 'Prototype Boundary'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-indigo-700 dark:text-cyan-300'
                      }`}
                    >
                      {adr.status}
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

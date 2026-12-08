import { useState } from 'react';
import { CheckCircle2, Circle, FileText, Search } from 'lucide-react';
import { GATE_ZERO_ITEMS } from '../data/projectBaseline';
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
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Audit Baseline · 08 December 2026 · SAR-DOC-001 & SAR-DOC-002
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
            Gate 0 & Repository Audit
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Product Charter v1.0 is approved, while PRD v1.0 (198 requirements across 16 modules)
            and candidate v1.1 await reconciliation. Use this register to review Gate 0 readiness
            and inspect the source specification files directly.
          </p>
        </div>

        <div className="text-left md:text-right shrink-0">
          <div className="text-xs text-slate-500">Local Review Progress</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {checkedStartIds.length} / {GATE_ZERO_ITEMS.length}
          </div>
        </div>
      </section>

      {/* Gate 0 Table */}
      <section aria-labelledby="gate0-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 id="gate0-heading" className="text-lg font-semibold text-slate-900">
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
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-700"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4 w-12">Check</th>
                  <th className="py-3 px-4 w-28">ID</th>
                  <th className="py-3 px-4">Requirement</th>
                  <th className="py-3 px-4">Evidence Needed</th>
                  <th className="py-3 px-4 w-52">Recorded Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredGateItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                      No Gate 0 requirements match "{searchQuery}".
                    </td>
                  </tr>
                ) : (
                  filteredGateItems.map((item) => {
                    const isChecked = checkedStartIds.includes(item.id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 align-top">
                          <button
                            type="button"
                            onClick={() => onToggleStartId(item.id)}
                            aria-label={`Toggle review mark for ${item.id}`}
                            className="text-slate-400 hover:text-indigo-800 cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 align-top font-mono tabular-nums text-xs font-medium text-slate-700">
                          {item.id}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-900 font-medium">
                          {item.requirement}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-600">
                          {item.evidenceNeeded}
                        </td>
                        <td className="py-3 px-4 align-top text-xs text-slate-700">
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
          <h2 id="repo-docs-heading" className="text-lg font-semibold text-slate-900">
            02. Source Repository Documents
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  (activeDoc?.id ?? selectedDocId) === doc.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {doc.path}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          {docsLoading ? (
            <div className="space-y-3">
              <div className="h-4 bg-slate-200 rounded w-1/3 animate-pulse" />
              <div className="h-3 bg-slate-100 rounded w-full animate-pulse" />
              <div className="h-3 bg-slate-100 rounded w-5/6 animate-pulse" />
            </div>
          ) : activeDoc ? (
            <div>
              <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-200 text-xs text-slate-600">
                <FileText className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-900">{activeDoc.title}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeDoc.path}</span>
              </div>
              <pre className="text-xs sm:text-sm font-mono text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[520px] overflow-y-auto">
                {activeDoc.content}
              </pre>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No repository documentation loaded.</p>
          )}
        </div>
      </section>
    </div>
  );
}

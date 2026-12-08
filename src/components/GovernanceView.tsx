import { ShieldCheck } from 'lucide-react';
import { SECURITY_RULES } from '../data/projectBaseline';
import type { AuditEntry, PermissionScope } from '../types/sarathi';

interface GovernanceViewProps {
  permissions: PermissionScope[];
  onTogglePermission: (id: string) => void;
  auditEntries: AuditEntry[];
}

export function GovernanceView({
  permissions,
  onTogglePermission,
  auditEntries,
}: GovernanceViewProps) {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-8 space-y-10">
      {/* Header */}
      <section className="pb-6 border-b border-slate-200">
        <p className="text-xs font-medium text-slate-500">
          Security Baseline · SEC-001 through SEC-010
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
          Privacy, Permissions & Retention Controls
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          PROJECT SĀRATHI enforces revocable least-privilege permissions (SEC-003, SEC-004),
          explicit user confirmation for consequential actions (SEC-005), and an ephemeral
          data-retention boundary for this M2 slice (SEC-006).
        </p>
      </section>

      {/* Permission Toggles + Data Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            01. Active Slice Permission Controls
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {permissions.map((perm) => {
              const isLockedOff = perm.id === 'workspace-actions';
              return (
                <div key={perm.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{perm.label}</span>
                      {perm.requiresConfirmation && (
                        <span className="text-xs font-normal text-slate-500">
                          · Requires Confirmation
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{perm.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isLockedOff}
                    onClick={() => onTogglePermission(perm.id)}
                    aria-pressed={perm.granted}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isLockedOff
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : perm.granted
                          ? 'bg-indigo-900 text-white border-indigo-900 hover:bg-indigo-800 cursor-pointer'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    {isLockedOff ? 'Blocked (M3)' : perm.granted ? 'Granted' : 'Revoked'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            02. First-Slice Data Retention Policy
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-sm text-slate-700 leading-relaxed">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Ephemeral In-Session Storage Only</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Messages exist only in browser memory for your active prototype session and are
              discarded when you click Clear Session or close the tab. No PostgreSQL database
              persistence is enabled prior to Gate 0 and privacy review completion.
            </p>
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3 leading-relaxed">
              Free-tier Gemini notice: Google&apos;s free Gemini tier states that submitted content
              may be used to improve its products. Use synthetic test data only—never confidential
              documents or real personal conversations.
            </p>
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Server-side prompt storage</span>
                <span className="font-medium text-slate-900">None</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Client secret exposure</span>
                <span className="font-medium text-slate-900">Zero (Server-only API key)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Telemetry / crash trackers</span>
                <span className="font-medium text-slate-900">Disabled</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Session Audit Log */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          03. Session Confirmation & Permission Log
        </h2>
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {auditEntries.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No permission changes or confirmed actions recorded in this session yet.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4 w-44">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4 w-32">Outcome</th>
                  <th className="py-3 px-4">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {auditEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{entry.action}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{entry.outcome}</td>
                    <td className="py-3 px-4 text-slate-600">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* SEC-001 to SEC-010 Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          04. Baseline Security & Privacy Safeguards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SECURITY_RULES.map((rule) => (
            <div key={rule.id} className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-xs font-mono font-medium text-indigo-900">
                <span>{rule.id}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans text-sm font-semibold text-slate-900">
                  {rule.title}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{rule.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

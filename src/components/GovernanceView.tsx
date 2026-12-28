import { ShieldCheck } from 'lucide-react';
import {
  ARCHITECTURE_GLOSSARY,
  MANDATORY_SAFEGUARDS,
  SECURITY_RULES,
} from '../data/projectBaseline';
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
      <section className="pb-6 border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)]">
        <p className="text-xs font-medium text-slate-500 dark:text-[#9AAEC5]">
          Security Baseline · SEC-001 through SEC-010
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-[#F2F6FC] mt-1">
          Privacy, Permissions & Policy Plane Controls
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#9AAEC5] mt-2 max-w-2xl leading-relaxed">
          PROJECT SĀRATHI enforces server-verified revocable permissions (SEC-003, SEC-004,
          SEC-008), SHA-256 digest-bound action confirmations (SEC-005), and an ephemeral
          in-memory session boundary for this web prototype (SEC-006).
        </p>
      </section>

      {/* Permission Toggles + Data Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            01. Server-Enforced Session Permission Controls
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)]">
            {permissions.map((perm) => {
              const isLockedOff = perm.id === 'workspace-actions';
              return (
                <div key={perm.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-[#F2F6FC]">
                      <span>{perm.label}</span>
                      {perm.requiresConfirmation && (
                        <span className="text-xs font-normal text-slate-500 dark:text-[#9AAEC5]">
                          · Requires Digest Confirmation
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#9AAEC5] leading-relaxed">
                      {perm.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isLockedOff}
                    onClick={() => onTogglePermission(perm.id)}
                    aria-pressed={perm.granted}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isLockedOff
                        ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-[#9AAEC5]/60 border-slate-200 dark:border-[rgba(142,185,221,0.16)] cursor-not-allowed'
                        : perm.granted
                          ? 'bg-indigo-700 text-white border-indigo-700 hover:bg-indigo-600 cursor-pointer'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer'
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
          <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
            02. Prototype Retention & Policy Boundary
          </h2>
          <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="flex items-center gap-2 text-slate-900 dark:text-[#F2F6FC] font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>Ephemeral In-Session Storage Only</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[#9AAEC5] leading-relaxed">
              Messages and memory notes stay in ephemeral browser/server-RAM session state and reset
              on reload or server restart. Policy proposals use server-verified SHA-256 parameter
              digests, while Operator plan previews remain simulated until M3 execution connectors
              and PostgreSQL persistence are approved.
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-md p-3 leading-relaxed">
              Free-tier Gemini notice: Google&apos;s free Gemini tier states that submitted content
              may be used to improve its products. Use synthetic test data only—never confidential
              documents or real personal conversations.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-[rgba(142,185,221,0.16)] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-[#9AAEC5]">Long-term database</span>
                <span className="font-medium text-slate-900 dark:text-[#F2F6FC]">
                  None (Ephemeral RAM)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-[#9AAEC5]">Client secret exposure</span>
                <span className="font-medium text-slate-900 dark:text-[#F2F6FC]">
                  Zero (Server-only API key)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-[#9AAEC5]">Multi-user auth / RLS</span>
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  Planned (M3 PostgreSQL)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-[#9AAEC5]">Reverse-proxy IP trust</span>
                <span className="font-medium text-slate-900 dark:text-[#F2F6FC]">
                  Configurable (TRUST_PROXY env)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-[#9AAEC5]">Telemetry / crash trackers</span>
                <span className="font-medium text-slate-900 dark:text-[#F2F6FC]">Disabled</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Session Audit Log */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
          03. Server &amp; Session Policy Audit Log
        </h2>
        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl overflow-hidden">
          {auditEntries.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-[#9AAEC5]">
              No permission changes or confirmed actions recorded in this session yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#0A111D] text-xs font-medium text-slate-600 dark:text-[#9AAEC5]">
                    <th className="py-3 px-4 w-32">Timestamp</th>
                    <th className="py-3 px-4 w-24">Source</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4 w-28">Outcome</th>
                    <th className="py-3 px-4">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)] text-xs sm:text-sm">
                  {auditEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-[#9AAEC5]">
                        {entry.timestamp}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-indigo-800 dark:text-cyan-400">
                        {entry.source === 'server' ? 'Server' : 'Session'}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#F2F6FC]">
                        {entry.action}
                      </td>
                      <td
                        className={`py-3 px-4 font-medium ${
                          entry.outcome === 'Blocked' || entry.outcome === 'Revoked'
                            ? 'text-red-700 dark:text-red-400'
                            : entry.outcome === 'Confirmed' || entry.outcome === 'Granted'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {entry.outcome}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-[#9AAEC5]">
                        {entry.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* SEC-001 to SEC-010 Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
          04. Baseline Security &amp; Privacy Safeguards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SECURITY_RULES.map((rule) => (
            <div
              key={rule.id}
              className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl p-4"
            >
              <div className="flex items-center gap-2 text-xs font-mono font-medium text-indigo-800 dark:text-cyan-400">
                <span>{rule.id}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans text-sm font-semibold text-slate-900 dark:text-[#F2F6FC]">
                  {rule.title}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#9AAEC5] mt-1.5 leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Policy Glossary */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
          05. Policy &amp; Architecture Glossary (SAR-MASTER-VISION-001)
        </h2>
        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)]">
          {ARCHITECTURE_GLOSSARY.map((item) => (
            <div key={item.term} className="p-3.5 flex flex-col sm:flex-row sm:gap-4">
              <span className="text-xs font-mono font-semibold text-indigo-800 dark:text-cyan-400 sm:w-36 shrink-0">
                {item.term}
              </span>
              <span className="text-xs text-slate-600 dark:text-[#9AAEC5] leading-relaxed">
                {item.meaning}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 10 Mandatory SĀRATHI Safeguards */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F2F6FC]">
          06. Ten Mandatory SĀRATHI Safeguards (SAR-CAP-001)
        </h2>
        <div className="bg-white dark:bg-[#101A29]/85 border border-slate-200 dark:border-[rgba(142,185,221,0.16)] rounded-xl divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.14)]">
          {MANDATORY_SAFEGUARDS.map((item) => (
            <div key={item.id} className="p-3.5 flex items-start gap-4 text-xs sm:text-sm">
              <span className="font-mono tabular-nums font-semibold text-indigo-800 dark:text-cyan-400 w-8 shrink-0">
                {String(item.id).padStart(2, '0')}
              </span>
              <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.rule}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

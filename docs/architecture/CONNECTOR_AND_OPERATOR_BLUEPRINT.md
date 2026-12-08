# PROJECT SĀRATHI — CONNECTOR & OPERATOR EXECUTION BLUEPRINT (`SAR-CONN-OP-001`)

**Version:** 1.0 (M5 Execution Contract & Boundary Specification)  
**Policy Rule:** Every Operator capability must visibly distinguish **`Planned`**, **`Simulated`**, and **`Real Verified Execution`** in both backend responses and client UI.

---

## 1. Authoritative Connector Contract

Every future OAuth, cloud service, browser automation, or local desktop connector MUST register a static manifest inspected by the Policy Plane before execution:

```typescript
interface SarathiConnectorContract {
  connectorId: string;           // e.g., "google-calendar-v1", "local-fs-read-v1", "browser-sandbox-v1"
  executionLocation: 'cloud-worker' | 'isolated-browser-sandbox' | 'paired-local-bridge';
  authMechanism: 'oauth2-pkce-server-vault' | 'mtls-paired-device-token';
  requiredScopes: string[];
  allowedActions: Array<{
    actionId: string;
    riskLevel: 'Low' | 'Medium' | 'High';
    requiresOneTimeConfirm: boolean;
    supportsStandingGrant: boolean;
    parameterSchemaJson: Record<string, unknown>;
    rollbackStrategy: 'compensating-api' | 'manual-restore' | 'irreversible-warn';
    verificationCheckTemplate: string;
  }>;
  dataAccessBoundary: string;
  rateLimitPerMinute: number;
}
```

---

## 2. Execution Reality Classification (Mandatory Anti-Deception Standard)

| Tier Label | Where Allowed | Backend Enforcement | Required UI Disclosure |
|---|---|---|---|
| **Planned** | Unimplemented connectors (`CAP-08`, `CAP-13`, `CAP-15`, browser/desktop runners) | Server hard-blocks (`403 POLICY_DENIED` on `workspace-actions`) | Explicit `Planned` / `Blocked` badge; disabled controls |
| **Simulated** | Web Prototype Operator workflow previews | `POST /api/policy/propose` sets `simulatedOnly: true`; `POST /api/policy/operator-sim` logs simulated approvals/skips/stops | Clear `Simulated Only (Web Prototype)` banner & per-step state chips |
| **Real Verified Execution** | Canonical M9–M11 post-threat-model connectors ONLY | Executed by signed worker lease after 8-step Policy confirmation + independent post-action `verificationCheck` | Shows connector target, verified post-action receipt, and audit ID |

---

## 3. Target Connector Blueprints

### A. Cloud Productivity Connectors (OAuth 2.0 + Server Vault, M10–M11)
- **Scope:** Calendar events, email drafts, task managers, note repositories.
- **Safety Rules:** Read/draft actions separated from external send/delete actions; external message sends NEVER qualify for standing authorization and always require one-time digest confirmation + human preview.
- **Token Custody:** OAuth refresh/access tokens encrypted at rest server-side; browser/LLM never receives raw bearer tokens.

### B. Isolated Browser Operator Sandbox (M9–M10)
- **Architecture:** Ephemeral containerized Chromium worker per workflow step with domain allowlists, private-IP SSRF blocking, zero shared persistent cookies across domains, and screenshot/DOM-state inspection.
- **Human Takeover Checkpoints:** Any login form, CAPTCHA, payment page, password prompt, or irreversible submit immediately pauses execution and prompts human takeover (`takeoverRequired`).

### C. Scoped Local Desktop Bridge (Windows/macOS/Linux, M12+)
- **Architecture:** Opt-in helper daemon paired to a user's `devices` public key fingerprint over authenticated localhost/IPC.
- **Strict Path & Command Allowlisting:** No arbitrary `shell.exec` from LLM output. Operations are strictly typed (`open_authorized_folder`, `read_allowlisted_file`, `launch_allowlisted_app`) inside user-chosen directory roots.
- **Kill Switch Propagation:** Local bridge polls/listens to cancellation channel and aborts active jobs instantaneously on Emergency Stop.

---

## 4. Failure & Recovery Matrix

| Failure Mode | Connector Behavior | User-Visible Recovery |
|---|---|---|
| OAuth token revoked / expired | Mark connector `Reauth Required`, halt step cleanly | Prompt user to reconnect scope manually; preserve drafted parameters |
| Network / downstream timeout | Bounded retry ONLY on idempotent reads; never blind-retry side-effecting writes | Surface partial step state (`Awaiting Human Check`) to prevent duplicate actions |
| Verification Check mismatch | Flag `Verification Failed`, halt downstream dependent steps | Present diff between expected and actual outcome + rollback/manual guidance |
| Emergency Stop triggered | Cancel queued steps, issue abort signal to worker/bridge, log audit | Display `Workflow Aborted (Emergency Stop)` across plan card |

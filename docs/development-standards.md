# Apigee development standards

Conventions agents and developers must follow when authoring proxies in this repo. These are
enforceable expectations, not suggestions. Pair with `AGENTS.md` (validation) and
`proxy-lifecycle.md` (process).

## Naming
- **Policy instance name = filename = `<Step>` name.** e.g. policy `Verify-API-Key-1` lives in
  `policies/Verify-API-Key-1.xml` and is referenced as `<Step><Name>Verify-API-Key-1</Name></Step>`.
- Prefix policy names by type for scanability: `AM-` AssignMessage, `EV-` ExtractVariables,
  `RF-` RaiseFault, `Q-` Quota, `SA-` SpikeArrest, `SC-` ServiceCallout, `JS-` Javascript,
  `OA-` OAuthV2, `VK-`/`Verify-API-Key-` VerifyAPIKey, `CORS-`, `KVM-`, etc.
- `DisplayName` should be human-readable; keep it in sync with `name`.
- Proxy names: `kebab-case`, include version where relevant (`orders-v1`).

## Structure & reuse
- One concern per policy; compose in flows. Keep `default.xml` flows readable.
- Factor cross-cutting logic (auth, CORS, threat protection, logging, spike arrest) into
  **shared flows** and attach with `FlowCallout`. Don't copy-paste policy sets between proxies.
- Put extraction/transform logic in policies, not in JavaScript/Java, unless the policy set
  genuinely can't express it. Prefer `ExtractVariables`/`AssignMessage`/`HTTPModifier` over code.

## Security (defaults)
- Authenticate at the edge: `VerifyAPIKey`, `OAuthV2`, `VerifyJWT`, or `VerifyIAM` (X) in the
  request PreFlow. Never trust the caller's identity claims unverified.
- Always apply threat protection on body-bearing requests: `JSONThreatProtection` /
  `XMLThreatProtection` and `RegularExpressionProtection` where relevant.
- **No secrets in proxy XML or resources.** Use encrypted KVM, property sets, or the target
  system's secret store. Do not log credentials, tokens, or PII.
- Set explicit `CORS` (X) / CORS-via-`AssignMessage` (Edge) rather than wildcard everything.
- Terminate/forward TLS appropriately; configure `SSLInfo` on target connections.

## Traffic management
- Protect backends with `SpikeArrest` (smoothing) and enforce business limits with `Quota`
  (or `LLMTokenQuota` for token-based AI limits, X). Tie quotas to API product / app, not to
  hardcoded counts.
- Use response caching (`ResponseCache`) for idempotent, cacheable responses; key on the
  varying inputs only.

## Error handling
- Define a consistent **error contract** (shape + status codes) and implement it with
  `RaiseFault` + `FaultRules`. Don't leak backend/stack details to clients.
- Set `continueOnError="false"` unless a policy is genuinely optional; handle expected faults
  explicitly in `FaultRules` rather than relying on default behavior.
- Use a `DefaultFaultRule` to normalize unexpected errors into the standard contract.

## Configuration & environments
- Backend URLs come from **TargetServers**, not hardcoded `<URL>`s, so the same bundle promotes
  across environments unchanged.
- Environment-specific values via KVM / property sets keyed by environment.

## Validation & review (required before merge)
1. Every policy validates: `node tools/dist/cli.js validate <file> --target <x|edge>`.
2. Bundle passes `apigeelint` and import-with-validation.
3. No secrets committed; no environment-specific hardcoding.
4. New/changed policies have or update an example under `examples/` if they introduce a pattern
   worth reusing.

## Apigee X vs Edge gotchas
- Confirm the **target product** before choosing policies; `policies.json` rejects the wrong
  ones. Common cross-product swaps: AssignMessage↔HTTPModifier (X adds HTTPModifier),
  StatisticsCollector→DataCapture (X), ExtensionCallout→ExternalCallout (X), CORS-via-
  AssignMessage→CORS policy (X).
- See `schemas/POLICIES.md` for element-level differences (MessageLogging CloudLogging,
  ServiceCallout Google auth, Quota options, etc.).

---
name: apigee-proxy-builder
description: Author, validate, and scaffold Apigee API proxies, policies, shared flows, target/proxy endpoints, and full bundles — grounded on the apigee-schemas kit so you never invent Apigee elements or emit unvalidated XML. Use whenever the task involves Apigee X / hybrid or Apigee Edge proxies, policy XML (Quota, OAuthV2, SpikeArrest, VerifyAPIKey, JSONThreatProtection, etc.), proxy/target endpoints, flows, conditions, message templates, or the apiproxy bundle layout.
---

# Apigee proxy builder

This skill grounds you on the **apigee-schemas** kit so you build *complete, validated* Apigee
proxy bundles instead of guessing element names or using the wrong product's features.

## Locate the kit first

This skill needs the `apigee-schemas` repo (schemas, `policies.json`, examples, validator CLI).
Find its path in this order and use the first that exists:

1. The `$APIGEE_SCHEMAS` environment variable.
2. A `apigee-schemas/` folder in or above the current working directory.
3. Ask the user where the repo is, or to clone it.

Throughout, `$KIT` means that repo root. The authoritative agent manual is `$KIT/AGENTS.md` —
read it when you need the full rules.

## The one rule that matters

**Never emit Apigee XML you have not validated.** A policy, ProxyEndpoint, TargetEndpoint,
SharedFlow, or APIProxy manifest is only "done" once it passes validation against its schema.

## Workflow

1. **Start from requirements.** Read the relevant file in `$KIT/client-requirements/`. If none
   exists, copy `$KIT/client-requirements/TEMPLATE.md` and fill it in with the user — it decides
   the target product, auth, limits, backends, resources, and the error contract. Mark unknowns
   `TBD`; don't silently assume.

2. **Fix the target product.** Apigee X / hybrid **or** Apigee Edge — pick one up front. It
   constrains the allowed policy set (`common` works on both). Never use a root whose
   `availability` is the other product.

3. **Confirm every root element exists.** Each policy/component root MUST be listed in
   `$KIT/policies.json`. If it isn't there, it doesn't exist — stop.
   ```bash
   cd "$KIT/tools" && npm install          # first time only; builds dist/
   node dist/cli.js list --target x        # or --target edge
   ```

4. **Author from examples — don't write from memory.** Copy
   `$KIT/examples/{common,edge,x,components}/<RootElement>.xml` and adapt it.

5. **Validate, and fix until clean.** Run after writing each file:
   ```bash
   node "$KIT/tools/dist/cli.js" validate path/to/Policy.xml --target x
   node "$KIT/tools/dist/cli.js" validate path/to/proxies/default.xml --target x
   ```
   If something won't validate, surface the validator output — never silence it by guessing.

6. **Wire it up** (the validator checks structure, not wiring):
   - A policy does nothing until attached as `<Step><Name>…</Name></Step>` in a flow.
   - Policy `name` attribute = policy filename = `<Step>` Name — all must match.
   - A `<RouteRule>` connects the ProxyEndpoint to a `<TargetEndpoint>`; the unconditional
     default RouteRule goes **last**.
   - `FlowCallout` attaches a `SharedFlow` via its SharedFlowBundle.

7. **Validate the assembled bundle before deploy** with Apigee tooling (`apigeelint`; import
   with `validate=true`). The kit validates individual files, not cross-references.

## Bundle layout

```
apiproxy/
  <proxy>.xml                 # APIProxy manifest        -> schemas/endpoints/apiproxy.xsd
  proxies/default.xml         # ProxyEndpoint            -> schemas/endpoints/proxy_endpoint.xsd
  targets/default.xml         # TargetEndpoint           -> schemas/endpoints/target_endpoint.xsd
  policies/*.xml              # one Step policy per file  -> schemas/policy/**/*.xsd
  resources/{jsc,py,java,xsl,oas,properties}/...
```

## Key constraints

- **JavaScript = Rhino, ES5.** No Node.js/npm/browser APIs; `timeLimit` is required. See
  `$KIT/docs/javascript-and-runtime.md`.
- **Conditions** use word/symbol operators (`Equals`/`=`, `MatchesPath`/`~/`, `JavaRegex`/`~~`,
  `and`/`or`); match on `proxy.pathsuffix` + `request.verb`; read a policy's variables only after
  that policy runs. See `$KIT/docs/conditions.md`.
- **Message templates** use `{flow.variable}`; availability depends on flow/timing and can differ
  X vs Edge. See `$KIT/docs/message-templates.md`.
- XSDs are permissive supersets — passing means "structurally legal", not "semantically
  complete". Follow `$KIT/examples/` for element order.

## Reference docs (in `$KIT/docs/` and `$KIT/schemas/`)

| Need | File |
| --- | --- |
| Full agent rules | `$KIT/AGENTS.md` |
| Bundle lifecycle | `$KIT/docs/proxy-lifecycle.md` |
| Naming, reuse, security, error handling | `$KIT/docs/development-standards.md` |
| Conditions syntax | `$KIT/docs/conditions.md` |
| Message templates & flow variables | `$KIT/docs/message-templates.md` |
| JavaScript / Rhino runtime | `$KIT/docs/javascript-and-runtime.md` |
| X vs Edge policy matrix | `$KIT/schemas/POLICIES.md` |
| Validator CLI | `$KIT/tools/README.md` |

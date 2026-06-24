# AGENTS.md — authoring complete Apigee API proxies with AI agents

This repo grounds AI agents that author **entire Apigee API proxy bundles** — not just
policies, but the proxy/target endpoints, flows, conditions, JavaScript, message templates,
and the bundle manifest — so agents do not invent elements or use the wrong product's features.

It provides: XSD **schemas** (`schemas/`), a machine-readable **manifest** (`policies.json`),
validated **examples** (`examples/`), a **validator CLI** (`tools/`), reference **docs**
(`docs/`), and per-engagement **requirements** (`client-requirements/`). This file works as
`AGENTS.md` and as `CLAUDE.md` / `.cursorrules` content — point your agent at it.

## The one rule that matters: never emit XML you have not validated

The schemas are the source of truth. Generated XML (a policy, a ProxyEndpoint, a SharedFlow)
is only "done" once it passes validation against its schema.

**For every file you write or edit:**

1. **Check the root element exists.** It MUST be in `policies.json` — as a `policy` (step
   policy) or a `component` (ProxyEndpoint, TargetEndpoint, SharedFlow, APIProxy,
   SharedFlowBundle). If it isn't listed, it doesn't exist — stop. (`apigee-policy list`)
2. **Respect the target product.** Decide **Apigee X / hybrid** vs **Edge** up front. Never use
   a root whose `availability` is the other product (`common` works on both). See
   `schemas/POLICIES.md`.
3. **Start from an example.** Copy `examples/<area>/<RootElement>.xml` and adapt. Don't write
   from memory.
4. **Validate, and fix until clean.**

```bash
# from tools/  (after: npm install)
node dist/cli.js validate ../MyProxy/apiproxy/policies/CORS-1.xml --target x
node dist/cli.js validate ../MyProxy/apiproxy/proxies/default.xml --target x
node dist/cli.js list --target edge        # every policy & component allowed for the target
```

If something won't validate, surface the validator output — never silence it by guessing.

## What "a full proxy" means (and where each piece is grounded)

A deployable bundle:

```
apiproxy/
  <proxy>.xml                 # APIProxy manifest        -> schemas/endpoints/apiproxy.xsd
  proxies/default.xml         # ProxyEndpoint            -> schemas/endpoints/proxy_endpoint.xsd
  targets/default.xml         # TargetEndpoint           -> schemas/endpoints/target_endpoint.xsd
  policies/*.xml              # one Step policy per file  -> schemas/policy/**/*.xsd
  resources/{jsc,py,java,xsl,oas,properties}/...
```

Shared flows: `sharedflowbundle/<name>.xml` (SharedFlowBundle) + `sharedflows/*.xml`
(SharedFlow). All of these root elements are in `policies.json` and have examples.

### Wiring rules (the validator checks structure, not wiring — you must get these right)
- A policy file does nothing until attached as a `<Step><Name>…</Name></Step>` in a flow.
- **Policy `name` attribute = policy filename = `<Step>` Name** must all match.
- A `<RouteRule>` connects the ProxyEndpoint to a `<TargetEndpoint>`; the unconditional default
  RouteRule goes **last**.
- `FlowCallout` attaches a `SharedFlow` (referenced via its SharedFlowBundle).

## Reference docs (read before authoring the relevant part)

| Topic | Doc |
| --- | --- |
| Bundle lifecycle: design → build → test → deploy → version → retire | `docs/proxy-lifecycle.md` |
| Naming, reuse, security, error-handling standards | `docs/development-standards.md` |
| **Conditions** (flow/step/route/fault rule syntax & operators) | `docs/conditions.md` |
| **Message templates** & flow-variable reference + scope | `docs/message-templates.md` |
| **JavaScript** policy & **Rhino** runtime (ES5; objects: context/request/crypto/httpClient) | `docs/javascript-and-runtime.md` |
| Per-policy X vs Edge availability matrix + element differences | `schemas/POLICIES.md` |

Key constraints to internalize:
- **JavaScript = Rhino, ES5.** No Node.js/npm/browser APIs; `timeLimit` is required. See the JS doc.
- **Conditions** use word/symbol operators (`Equals`/`=`, `MatchesPath`/`~/`, `JavaRegex`/`~~`,
  `and`/`or`); match on `proxy.pathsuffix` + `request.verb`; read policy vars only after that
  policy runs.
- **Message templates** use `{flow.variable}`; variable availability depends on flow/timing and
  can differ X vs Edge.

## Authoring conventions & validator leniency
- The XSDs are permissive **supersets** (`minOccurs=0`, string types) so they validate both
  products; passing means "structurally legal", not "semantically complete".
- **Element order:** a few original policy schemas (`Quota`, `ExtractVariables`, `OAuthV2`,
  `JSONThreatProtection`) use strict `xs:sequence`. Endpoint schemas are order-tolerant. When in
  doubt, follow `examples/`.
- The combined `all_policies*.xsd` are catalogs, not strict composite schemas — validate a file
  against its own schema (the CLI does this via `policies.json`).

## Whole-bundle validation (beyond this repo)
This repo validates individual files (policies and components). Before deploying, also validate
the assembled bundle and its cross-references with Apigee tooling: `apigeelint`, and import with
validation (`apigeecli apis create --validate` for X, Management API `?validate=true` for Edge).
See `docs/proxy-lifecycle.md`.

## Start from requirements
Per-proxy requirements live in `client-requirements/`. Read the relevant file (target product,
auth, limits, backends, error contract, compliance) **before** choosing policies/endpoints. If
none exists, create one from `client-requirements/TEMPLATE.md` and confirm gaps with the user.

## Repo map

| Path | Use |
| --- | --- |
| `policies.json` | Source of truth: every policy **and** component, its `availability`, `kind`, and `schema`. |
| `schemas/policy/{common,edge,x}/*.xsd` | Policy schemas. |
| `schemas/endpoints/*.xsd` | Proxy components: ProxyEndpoint, TargetEndpoint, SharedFlow, APIProxy, SharedFlowBundle. |
| `schemas/POLICIES.md` | X vs Edge matrix + element-level differences. |
| `examples/{common,edge,x,components}/*.xml` | Validated starting points. |
| `tools/` | The `apigee-policy` validator/manifest CLI. |
| `docs/` | Lifecycle, standards, conditions, message templates, JavaScript/runtime. |
| `client-requirements/` | Per-engagement requirements (start from `TEMPLATE.md`). |

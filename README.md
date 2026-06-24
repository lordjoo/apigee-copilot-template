# apigee-schemas

A grounding kit for building **complete, validated Apigee API proxy bundles with AI code
agents** — not just policies, but proxy/target endpoints, flows, conditions, JavaScript,
message templates, and the bundle manifest. The goal is simple: **agents never invent Apigee
elements or use the wrong product's features, and never emit XML they haven't validated.**

It bundles everything an agent needs in one place:

- **Schemas** (`schemas/`) — XSDs for every policy and proxy component (the source of truth).
- **Manifest** (`policies.json`) — machine-readable list of every valid root element, its
  product availability, kind, and schema file.
- **Examples** (`examples/`) — validated starting points to copy and adapt.
- **Validator CLI** (`tools/`) — `apigee-policy`: validate any XML against its schema, no Java
  or native binaries required.
- **Docs** (`docs/`) — how to build proxies correctly (lifecycle, standards, conditions, etc.).
- **Requirements** (`client-requirements/`) — per-engagement intake that drives each build.
- **Skill** (`skill/`) — an installable skill that grounds Claude Code and Codex on this kit.

> **Start here if you are an AI agent:** read [`AGENTS.md`](AGENTS.md). It is the operating
> manual (also usable as `CLAUDE.md` / `.cursorrules`) and states the one rule that matters —
> *never emit XML you have not validated.*

## The workflow at a glance

1. **Capture requirements.** Copy [`client-requirements/TEMPLATE.md`](client-requirements/TEMPLATE.md)
   per proxy. Requirements decide the target product, auth, limits, backends, resources, and the
   error contract — read them *before* choosing policies.
2. **Pick the target product.** Apigee X / hybrid vs Apigee Edge. This constrains the allowed
   policy set (`common` works on both).
3. **Author from examples.** Copy `examples/<area>/<RootElement>.xml` and adapt — don't write
   from memory. Every root element you use must exist in `policies.json`.
4. **Validate every file** against its schema and fix until clean:
   ```bash
   cd tools && npm install
   node dist/cli.js list --target x                         # what's allowed
   node dist/cli.js validate ../path/to/Policy.xml --target x
   ```
5. **Validate the assembled bundle** before deploying (`apigeelint`, import with `validate=true`).
   See [`docs/proxy-lifecycle.md`](docs/proxy-lifecycle.md).

## What a deployable bundle looks like

```
apiproxy/
  <proxy>.xml                 # APIProxy manifest        -> schemas/endpoints/apiproxy.xsd
  proxies/default.xml         # ProxyEndpoint            -> schemas/endpoints/proxy_endpoint.xsd
  targets/default.xml         # TargetEndpoint           -> schemas/endpoints/target_endpoint.xsd
  policies/*.xml              # one Step policy per file  -> schemas/policy/**/*.xsd
  resources/{jsc,py,java,xsl,oas,properties}/...
```

A policy does nothing until attached as a `<Step>` in a flow, and the policy `name` attribute,
filename, and `<Step>` name must all match. See `AGENTS.md` for the full wiring rules.

## Repo map

| Path | What's there | More |
| --- | --- | --- |
| [`AGENTS.md`](AGENTS.md) | Operating manual for agents authoring full proxies. | — |
| [`policies.json`](policies.json) | Source of truth: every policy & component, its availability/kind/schema. | — |
| `schemas/` | Policy XSDs (`common`/`edge`/`x`) + proxy component schemas. | [README](schemas/README.md), [POLICIES.md](schemas/POLICIES.md) |
| `examples/` | Validated XML to copy: `common/`, `edge/`, `x/`, `components/`. | — |
| `tools/` | The `apigee-policy` validator/manifest CLI. | [README](tools/README.md) |
| `docs/` | Lifecycle, standards, conditions, message templates, JS/Rhino runtime. | — |
| `client-requirements/` | Per-engagement requirements (start from `TEMPLATE.md`). | [README](client-requirements/README.md) |
| `skill/` | Installable Claude Code / Codex skill + install scripts. | [README](skill/README.md) |
| `proxies/` | Example built proxy bundle(s). | — |

## Apigee X vs Edge

Policy availability is tracked in `policies.json` and `schemas/POLICIES.md`:

- `common` — available in **both** Apigee X / hybrid and Apigee Edge.
- `x` — **Apigee X / hybrid only** (e.g. CORS, DataCapture, the AI / Model Armor policies).
- `edge` — **Apigee Edge only** (e.g. LDAP, OAuthV1, ConcurrentRatelimit, StatisticsCollector).

Decide the product up front; the validator's `--target` flag enforces it.

## Tooling quick reference

```bash
cd tools && npm install              # builds dist/ via the prepare script
node dist/cli.js validate <file.xml ...> [--target x|edge]
node dist/cli.js list [--target x|edge]
node dist/cli.js check               # validate every committed example (CI gate)
node dist/cli.js gen-manifest        # regenerate policies.json after schema changes
node dist/cli.js gen-examples        # regenerate examples/
```

## License

Schemas and examples derive from Google's Apigee tooling and are licensed under the Apache
License, Version 2.0. See license headers in `schemas/`.

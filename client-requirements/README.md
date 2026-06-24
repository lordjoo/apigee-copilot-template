# Client / proxy requirements

This folder holds the **requirements that drive each proxy build**. An AI agent reads the
relevant requirements file *before* selecting policies or scaffolding a proxy: it decides the
target product (which constrains the allowed policy set), the auth model, limits, backends,
the resources to expose, and the error contract.

The template is intentionally small and structured so that:
- a human can fill it in quickly, and
- an agent can read it top-to-bottom and turn it into a deployable bundle without guessing.

## Files

| File | Purpose |
| --- | --- |
| `TEMPLATE.md` | The intake template. Copy it per engagement. |
| `example-orders-api.md` | A worked, multi-resource example you can read as a reference. |
| `<your-proxy>.md` | One filled-in file per proxy you build. |

## How to use

1. **Copy** `TEMPLATE.md` to `client-requirements/<client-or-proxy-name>.md`.
2. **Fill in every section.** Mark unknowns as `TBD` and raise them with the stakeholder — never
   silently assume.
3. **Add one `### Resource` block per API resource** in §4 (see below). Duplicate the block as
   many times as you have resources.
4. **Keep it updated** as the source of truth for that proxy, and link the proxy bundle back to it.

## How the template is organised

The file has two kinds of sections:

- **Global sections** that apply to the whole proxy — platform (§2), base path (§3),
  authentication (§5), traffic (§6), backends (§7), mediation (§8), error contract (§9),
  logging (§10), security/compliance (§11), and non-functional needs (§12).
- **Per-resource blocks** in §4. Each resource declares its path, operations, any auth that
  differs from the global default, and **at least one sample request and sample response**.

### Multiple resources

§4 is repeatable. A proxy that exposes `/orders`, `/orders/{id}`, and `/customers/{id}` gets two
`### Resource` blocks (`orders` and `customers`), each with its own operations and samples. The
global base path in §3 is the common prefix; resource paths are relative to it.

### Sample request / response

Every resource block carries a fenced ```` ```http ```` sample request and response, and §9 carries
a sample error response. These do double duty:
- they make the contract unambiguous for whoever builds the proxy, and
- they are the raw material for **generated documentation** (developer-portal pages, OpenAPI
  examples, READMEs) — an agent can lift them directly instead of inventing payloads.

## Why it lives here

Putting requirements next to the schemas, manifest, and standards means an AI agent has, in one
place: **what to build** (this folder), **what's allowed** (`policies.json`,
`schemas/POLICIES.md`), **how to build it** (`docs/`), and **how to prove it's correct**
(`tools/` validator). See the repo-root `AGENTS.md` for the workflow that ties them together.

## From requirements to a proxy (the short version)

1. Read §2 to fix the **target product** (X vs Edge) — this constrains the allowed policy set.
2. Read §4 to enumerate **resources and operations** → ProxyEndpoint flows + conditions.
3. Read §5–§9 to pick **policies** (auth, quota, spike arrest, validation, mediation, faults).
4. Read §7 for **targets** (TargetServers, target auth).
5. Build, then **validate every file** against its schema before calling it done (see `AGENTS.md`).

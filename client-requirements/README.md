# Client / proxy requirements

This folder holds the **requirements that drive each proxy build**. Agents must read the
relevant requirements file *before* selecting policies or scaffolding a proxy — requirements
decide the target product (which constrains the allowed policy set), the auth model, limits,
backends, and the error contract.

## How to use

1. Copy `TEMPLATE.md` to `client-requirements/<client-or-proxy-name>.md`.
2. Fill in every section. Mark unknowns as `TBD` and raise them with the stakeholder — do not
   silently assume.
3. Keep it updated as the source of truth for that proxy. Link the proxy bundle back to it.

## Why it lives here

Putting requirements next to the schemas, manifest, and standards means an AI agent has, in
one place: **what to build** (this folder), **what's allowed** (`policies.json`,
`schemas/POLICIES.md`), **how to build it** (`docs/`), and **how to prove it's correct**
(`tools/` validator). See `AGENTS.md` for the workflow that ties them together.

## Files

- `TEMPLATE.md` — the intake template to copy per engagement.
- `example-orders-api.md` — a worked example.

# apigee-policy — schema validator & manifest CLI

Grounds AI agents (and humans) building Apigee proxies on the policy XSDs in this repo:
it tells you which policies exist, which product they belong to, and whether a given policy
XML is valid. Pure JS/WASM (libxml2 via `xmllint-wasm`) — no native build, no Java, no xmllint
binary required.

## Install / build

```bash
cd tools
npm install        # also builds dist/ via the prepare script
```

Run either the built CLI (`node dist/cli.js …`) or via tsx (`npm run <script>`).

## Commands

| Command | What it does |
| --- | --- |
| `validate <file.xml ...> [--target x\|edge]` | Validate policy XML: exists in manifest → allowed for target → matches schema. Exit 1 on any failure. |
| `list [--target x\|edge]` | List valid policies and their availability. |
| `gen-manifest` | Regenerate `../policies.json` from the XSDs. Run after changing schemas. |
| `gen-examples` | Regenerate `../examples/` (each validated before writing). |
| `check` | Validate every committed example (use in CI). |

```bash
node dist/cli.js validate ../my-proxy/apiproxy/policies/CORS-1.xml --target x
node dist/cli.js list --target edge
```

## How it works

- `policies.json` (the manifest) maps every **root element** → `availability`
  (`common` / `edge` / `x`), `kind` (`policy` / `component`), and `schema` file. Policies are
  found by walking each policy `.xsd` and selecting global elements whose type chain extends
  `stepDefinitionBean` (the policy base), which excludes helper elements automatically;
  **components** (ProxyEndpoint, TargetEndpoint, SharedFlow, APIProxy, SharedFlowBundle) come
  from `schemas/endpoints/`.
- `validate` detects the root element, looks it up in the manifest (unknown ⇒ likely
  hallucination), enforces `--target`, then validates the XML against that one self-contained
  schema file with libxml2.

## Use as a CI gate

```bash
cd tools && npm ci && node dist/cli.js check          # examples still valid
node dist/cli.js validate path/to/changed/*.xml --target x
```

## Programmatic use

```ts
import { validatePolicyXml } from "./src/validate.js";
const r = await validatePolicyXml(xmlString, { target: "x" });
// r => { ok, rootElement, policy, availability, errors }
```

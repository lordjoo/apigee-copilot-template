# Apigee proxy builder

Use this when building Apigee API proxies, policies, shared flows, proxy/target endpoints, or
full `apiproxy` bundles (Apigee X / hybrid or Apigee Edge). It grounds you on the
**apigee-schemas** kit so you never invent Apigee elements or emit unvalidated XML.

## Locate the kit

Find the `apigee-schemas` repo and call its root `$KIT`, using the first that exists:
1. `$APIGEE_SCHEMAS` environment variable.
2. An `apigee-schemas/` folder in or above the working directory.
3. Ask the user / clone it.

The authoritative manual is `$KIT/AGENTS.md`.

## The one rule

**Never emit Apigee XML you have not validated.** XML is "done" only after it passes validation
against its schema.

## Steps

1. **Requirements first.** Read `$KIT/client-requirements/<proxy>.md`, or copy
   `$KIT/client-requirements/TEMPLATE.md` and fill it in with the user (target product, auth,
   limits, backends, resources, error contract). Mark unknowns `TBD`.
2. **Pick the target product** (Apigee X / hybrid vs Edge) up front — it constrains the allowed
   policy set. `common` works on both; never use a root whose availability is the other product.
3. **Confirm the root element exists** in `$KIT/policies.json` (`node dist/cli.js list --target x`
   from `$KIT/tools`). Not listed ⇒ it doesn't exist ⇒ stop.
4. **Copy from `$KIT/examples/{common,edge,x,components}/`** — never write XML from memory.
5. **Validate every file and fix until clean:**
   ```bash
   cd "$KIT/tools" && npm install      # first time only
   node dist/cli.js validate path/to/Policy.xml --target x
   ```
   Surface validator output on failure; do not guess.
6. **Wire it:** policy `name` = filename = `<Step>` Name; attach policies as `<Step>` in flows;
   default `<RouteRule>` goes last; `FlowCallout` attaches a SharedFlow.
7. **Validate the whole bundle before deploy** (`apigeelint`, import with `validate=true`).

## Constraints

- JavaScript = **Rhino, ES5**, `timeLimit` required (`$KIT/docs/javascript-and-runtime.md`).
- Conditions: `Equals`/`=`, `MatchesPath`/`~/`, `JavaRegex`/`~~`; match `proxy.pathsuffix` +
  `request.verb` (`$KIT/docs/conditions.md`).
- Message templates use `{flow.variable}` (`$KIT/docs/message-templates.md`).
- Follow `$KIT/examples/` for element order; XSDs are permissive supersets.

See `$KIT/schemas/POLICIES.md` for the X vs Edge policy matrix.

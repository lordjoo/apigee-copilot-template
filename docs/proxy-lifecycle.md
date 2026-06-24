# Apigee API proxy lifecycle

A shared reference for how proxies move from idea to retirement. Agents should follow this
when scaffolding, changing, or reviewing a proxy. Steps that differ between **Apigee X /
hybrid** and **Apigee Edge** are called out.

## 1. Design
- Capture requirements first (`client-requirements/`): target product, consumers, auth model,
  rate limits, backends/targets, payload shapes, error contract, SLAs, compliance.
- Define the API contract (OpenAPI). Validate requests/responses at runtime with the
  `OASValidation` policy where appropriate.
- Decide the **target product** (X/hybrid vs Edge). This fixes which policies are allowed —
  see `policies.json` / `schemas/POLICIES.md`.
- Identify cross-cutting concerns to factor into **shared flows** (auth, CORS, logging,
  threat protection, traffic management).

## 2. Build
Standard bundle layout:

```
apiproxy/
  <proxy>.xml                 # proxy manifest (basepaths, policy list)
  proxies/default.xml         # ProxyEndpoint: PreFlow/Flows/PostFlow + RouteRules
  targets/default.xml         # TargetEndpoint: HTTPTargetConnection, target flows
  policies/*.xml              # one file per policy (root name == filename == Step name)
  resources/{jsc,py,java,xsl,oas,properties}/...
```

- Author each policy, then **validate it** (see `AGENTS.md`): exists in manifest → allowed for
  target → matches schema. Start from `examples/`.
- Attach every policy as a `<Step>` in a flow; an unattached policy never executes.
- Externalize config: **KeyValueMap** (`KeyValueMapOperations`) for mutable/secret-ish values,
  **property sets** (`ReadPropertySet`, X) for static config, **TargetServers** for backend
  endpoints per environment. Never hardcode secrets or environment-specific URLs.

## 3. Test
- **Static:** validate policies with this repo's CLI; lint the bundle with `apigeelint`.
- **Bundle validation:** import with validation before deploy
  (Management API `?validate=true`, or `apigeecli apis create --validate`).
- **Functional:** integration tests against a deployed revision (e.g. `apickli`, Postman/Newman,
  or REST-assured). Keep tests in the repo next to the proxy.
- **Trace/Debug:** use Debug sessions (X) / Trace (Edge), and `TraceCapture` (X) to surface
  custom variables.

## 4. Deploy
- Artifacts are immutable **revisions**; you deploy a revision to an **environment**.
- **Apigee X / hybrid:** environments belong to an org and are attached to environment groups
  (hostnames). Deploy with `apigeecli apis deploy` (often needs a service account for
  data-plane access). Deployments can require **revision override** or use safe rollout.
- **Apigee Edge:** environments are typically `test` / `prod`. Deploy via Management API or
  `apigeetool`. Edge supports zero-downtime **seamless deployment** between revisions.
- Promote the *same* revision artifact across environments — never rebuild per environment.

## 5. CI/CD
- Pipeline: lint → validate (this CLI + apigeelint) → unit/JS tests → bundle-import validate →
  deploy to test → integration tests → promote to prod.
- Tooling: `apigeecli` (X), `apigeetool`/Maven `apigee-deploy-plugin` (Edge), `apigee-go-gen`.
- Gate merges on validation passing. Treat schema-validation failures as build failures.

## 6. Versioning & change management
- Version in the **base path** for breaking changes (`/v1`, `/v2`); keep versions running in
  parallel during migration.
- Manage consumer access with **API products** + developer apps; rotate credentials via the
  developer portal / Management API.
- Use revisions for rollback (redeploy a previous revision).

## 7. Monitoring & operations
- Analytics + custom data: `StatisticsCollector` (Edge) / `DataCapture` (X).
- Logging: `MessageLogging` (syslog; X also supports Cloud Logging).
- Alerting via Apigee API Monitoring / Cloud Monitoring.

## 8. Deprecation & retirement
- Announce, set sunset dates, optionally return deprecation headers via `AssignMessage`
  (Edge) / `HTTPModifier` (X).
- Undeploy the revision, then delete once consumers have migrated. Retire the API product and
  revoke credentials.

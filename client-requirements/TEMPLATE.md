# Requirements: <PROXY OR CLIENT NAME>

> Copy this file per proxy/engagement. Fill every field; use `TBD` for unknowns and follow up.
> Keep it concise — this file is the source of truth an AI agent reads before choosing policies.

## 1. Overview
- **Proxy name:** <kebab-case, e.g. orders-v1>
- **Owner / stakeholder:**
- **Summary:** <what the API does, who consumes it>
- **Status / target date:**

## 2. Platform (decides the allowed policy set)
- **Target product:** Apigee X / hybrid  |  Apigee Edge   ← pick one
- **Org / environments:** <e.g. eval org; envs: dev, test, prod>
- **Environment group / hostnames (X):**

## 3. API contract (global)
- **Base path / version:** </v1/...>  — the path all resources below hang off
- **OpenAPI spec:** <link or resources/oas/...>  | validate at runtime? yes/no

## 4. API resources

> One `### Resource` block per resource. Each lists its operations and at least one
> sample request/response pair. Duplicate the block as many times as needed.

### Resource: <name, e.g. orders>
- **Path:** <relative to base path, e.g. /orders, /orders/{id}>
- **Operations:** <verbs, e.g. GET (list), GET (by id), POST (create)>
- **Auth override:** <only if it differs from §5; else "inherits global">
- **Notes:** <pagination, filtering, idempotency, anything resource-specific>

**Sample request**
```http
POST /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "c-123",
  "items": [{ "sku": "ABC", "qty": 2 }]
}
```

**Sample response**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "orderId": "o-789",
  "status": "created"
}
```

<!-- Copy the "### Resource" block above for each additional resource. -->

## 5. Authentication & consumers
- **Consumer types:** <partners, internal, public>
- **Auth model:** API key | OAuth2 (grant types?) | JWT (issuer/JWKS?) | IAM (X) | mTLS | none
- **API products / app onboarding:**

## 6. Traffic management
- **Rate limits (Quota):** <count / interval / per app|product|developer>
- **Spike protection (SpikeArrest):** <rate>
- **Caching:** <which resources/operations are cacheable, TTL>
- **AI token limits (X, if LLM):** <LLMTokenQuota?>

## 7. Backends / targets
- **Target systems:** <names + per-env URLs → TargetServers>
- **Target auth:** <none | Google ID token (X) | basic | mTLS>
- **Timeouts / retries:**

## 8. Mediation & transformation
- **Request/response transforms:** <JSON↔XML, field mapping, header/query manipulation>
- **Validation:** <OASValidation, JSON/XML threat protection, regex protection>

## 9. Error contract
- **Standard error shape:** <JSON schema for errors>
- **Status code mapping:** <backend/edge faults → client codes>

**Sample error response**
```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "error": { "code": "invalid_request", "message": "items is required", "requestId": "..." }
}
```

- **What must NOT be exposed:** <stack traces, backend hostnames, PII>

## 10. Logging, analytics, monitoring
- **Custom data to capture:** <DataCapture (X) / StatisticsCollector (Edge)>
- **Logging targets:** <syslog / Cloud Logging (X)>
- **Alerts / SLOs:**

## 11. Security & compliance
- **Secrets handling:** <KVM (encrypted) / property sets / external vault>
- **Data classification / PII:** <fields, masking requirements>
- **Compliance:** <PCI, HIPAA, GDPR, data residency>

## 12. Non-functional
- **Expected throughput / latency budget:**
- **Availability / DR:**

## 13. Open questions / assumptions
- <list TBDs and assumptions to confirm>

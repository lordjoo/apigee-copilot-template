# Requirements: orders-v1 (worked example)

> Illustrative example showing how a filled-in requirements file drives policy selection.

## 1. Overview
- **Proxy name:** orders-v1
- **Owner / stakeholder:** Retail Platform team
- **Summary:** Public-facing REST API for partners to create and query orders and manage
  customers; fronts internal microservices.
- **Status / target date:** Build in progress.

## 2. Platform
- **Target product:** Apigee X / hybrid
- **Org / environments:** retail-prod org; envs: dev, test, prod
- **Environment group / hostnames:** api.example.com

## 3. API contract (global)
- **Base path / version:** /v1
- **OpenAPI spec:** resources/oas/orders-v1.yaml — validate at runtime: yes

## 4. API resources

### Resource: orders
- **Path:** /orders, /orders/{id}
- **Operations:** GET (list), GET (by id), POST (create)
- **Auth override:** inherits global
- **Notes:** GET /orders/{id} is cacheable (60s). POST is idempotent via `Idempotency-Key` header.

**Sample request**
```http
POST /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "customerId": "c-123",
  "items": [{ "sku": "ABC-1", "qty": 2 }]
}
```

**Sample response**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "orderId": "o-789",
  "status": "created",
  "total": 49.98
}
```

### Resource: customers
- **Path:** /customers/{id}
- **Operations:** GET (by id)
- **Auth override:** inherits global
- **Notes:** Returns customer email — must not be logged (see §11).

**Sample request**
```http
GET /v1/customers/c-123 HTTP/1.1
Host: api.example.com
Authorization: Bearer <access_token>
```

**Sample response**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "customerId": "c-123",
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

## 5. Authentication & consumers
- **Consumer types:** external partners
- **Auth model:** OAuth2 (client_credentials) verified with VerifyAccessToken; partner apps via
  API products.

## 6. Traffic management
- **Quota:** 10,000 req / day per app (from API product).
- **SpikeArrest:** 30ps.
- **Caching:** GET /orders/{id} cacheable 60s.

## 7. Backends / targets
- **Target systems:** orders-svc, customers-svc (TargetServer per env).
- **Target auth:** Google ID token (service-to-service).
- **Timeouts:** 30s.

## 8. Mediation & transformation
- **Transforms:** none (pass-through JSON).
- **Validation:** OASValidation on requests; JSONThreatProtection on POST.

## 9. Error contract
- **Shape:** `{ "error": { "code": string, "message": string, "requestId": string } }`
- **Mapping:** 401 invalid token, 403 quota exceeded, 429 spike, 404 unknown order, 502 backend.

**Sample error response**
```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "error": { "code": "not_found", "message": "order o-000 does not exist", "requestId": "rq-42" }
}
```

- **Must NOT expose:** backend hostnames, stack traces.

## 10. Logging, analytics, monitoring
- **Custom data:** capture apiproduct + responseTime via DataCapture.
- **Logging:** Cloud Logging.

## 11. Security & compliance
- **Secrets:** target SA handled by Apigee; no secrets in bundle.
- **PII:** customer email — do not log payloads.
- **Compliance:** GDPR (EU data residency).

## 12. Non-functional
- **Expected throughput / latency budget:** ~50 rps peak; < 300ms added latency.
- **Availability / DR:** 99.9%; multi-region target.

## 13. Open questions / assumptions
- None outstanding for this example.

---

## Resulting policy set (all Apigee X / common — validated against policies.json)
- Request PreFlow: `SpikeArrest` (SA-1) → `OAuthV2` VerifyAccessToken (OA-Verify) →
  `OASValidation` (OAS-1) → `JSONThreatProtection` (JTP-1, POST only) → `Quota` (Q-1).
- Target: `DataCapture` (DC-1); Google ID token auth on `HTTPTargetConnection`.
- Response: `ResponseCache` (RC-1) for GET /orders/{id}.
- Faults: `RaiseFault` (RF-*) + DefaultFaultRule implementing the error contract.

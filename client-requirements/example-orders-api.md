# Requirements: orders-v1 (worked example)

> Illustrative example showing how a filled-in requirements file drives policy selection.

## 1. Overview
- **Proxy name:** orders-v1
- **Owner / stakeholder:** Retail Platform team
- **Summary:** Public-facing REST API for partners to create and query orders; fronts an
  internal Orders microservice.
- **Status / target date:** Build in progress.

## 2. Platform
- **Target product:** Apigee X / hybrid
- **Org / environments:** retail-prod org; envs: dev, test, prod
- **Environment group / hostnames:** api.example.com

## 3. API contract
- **Base path / version:** /v1/orders
- **OpenAPI spec:** resources/oas/orders-v1.yaml — validate at runtime: yes
- **Operations:** GET /orders, GET /orders/{id}, POST /orders

## 4. Consumers & authentication
- **Consumer types:** external partners
- **Auth model:** OAuth2 (client_credentials) verified with VerifyAccessToken; partner apps via
  API products.

## 5. Traffic management
- **Quota:** 10,000 req / day per app (from API product).
- **SpikeArrest:** 30ps.
- **Caching:** GET /orders/{id} cacheable 60s.

## 6. Backends / targets
- **Target systems:** orders-svc (TargetServer per env).
- **Target auth:** Google ID token (service-to-service).
- **Timeouts:** 30s.

## 7. Mediation & transformation
- **Transforms:** none (pass-through JSON).
- **Validation:** OASValidation on requests; JSONThreatProtection on POST.

## 8. Error contract
- **Shape:** `{ "error": { "code": string, "message": string, "requestId": string } }`
- **Mapping:** 401 invalid token, 403 quota exceeded, 429 spike, 404 unknown order, 502 backend.
- **Must NOT expose:** backend hostnames, stack traces.

## 9. Logging, analytics, monitoring
- **Custom data:** capture apiproduct + responseTime via DataCapture.
- **Logging:** Cloud Logging.

## 10. Security & compliance
- **Secrets:** target SA handled by Apigee; no secrets in bundle.
- **PII:** order contains customer email — do not log payloads.
- **Compliance:** GDPR (EU data residency).

## Resulting policy set (all Apigee X / common — validated against policies.json)
- Request PreFlow: `SpikeArrest` (SA-1) → `OAuthV2` VerifyAccessToken (OA-Verify) →
  `OASValidation` (OAS-1) → `JSONThreatProtection` (JTP-1, POST only) → `Quota` (Q-1).
- Target: `DataCapture` (DC-1); Google ID token auth on `HTTPTargetConnection`.
- Response: `ResponseCache` (RC-1) for GET by id.
- Faults: `RaiseFault` (RF-*) + DefaultFaultRule implementing the error contract.

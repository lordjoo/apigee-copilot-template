# Requirements: <PROXY OR CLIENT NAME>

> Copy this file per proxy/engagement. Fill every field; use `TBD` for unknowns and follow up.

## 1. Overview
- **Proxy name:** <kebab-case, e.g. orders-v1>
- **Owner / stakeholder:**
- **Summary:** <what the API does, who consumes it>
- **Status / target date:**

## 2. Platform (decides the allowed policy set)
- **Target product:** Apigee X / hybrid  |  Apigee Edge   ← pick one
- **Org / environments:** <e.g. eval org; envs: dev, test, prod>
- **Environment group / hostnames (X):**

## 3. API contract
- **Base path / version:** </v1/...>
- **OpenAPI spec:** <link or resources/oas/...>  | validate at runtime? yes/no
- **Operations:** <list verbs+paths or link>

## 4. Consumers & authentication
- **Consumer types:** <partners, internal, public>
- **Auth model:** API key | OAuth2 (grant types?) | JWT (issuer/JWKS?) | IAM (X) | mTLS | none
- **API products / app onboarding:**

## 5. Traffic management
- **Rate limits (Quota):** <count / interval / per app|product|developer>
- **Spike protection (SpikeArrest):** <rate>
- **Caching:** <what is cacheable, TTL>
- **AI token limits (X, if LLM):** <LLMTokenQuota?>

## 6. Backends / targets
- **Target systems:** <names + per-env URLs → TargetServers>
- **Target auth:** <none | Google ID token (X) | basic | mTLS>
- **Timeouts / retries:**

## 7. Mediation & transformation
- **Request/response transforms:** <JSON↔XML, field mapping, header/query manipulation>
- **Validation:** <OASValidation, JSON/XML threat protection, regex protection>

## 8. Error contract
- **Standard error shape:** <JSON schema for errors>
- **Status code mapping:** <backend/edge faults → client codes>
- **What must NOT be exposed:** <stack traces, backend hostnames, PII>

## 9. Logging, analytics, monitoring
- **Custom data to capture:** <DataCapture (X) / StatisticsCollector (Edge)>
- **Logging targets:** <syslog / Cloud Logging (X)>
- **Alerts / SLOs:**

## 10. Security & compliance
- **Secrets handling:** <KVM (encrypted) / property sets / external vault>
- **Data classification / PII:** <fields, masking requirements>
- **Compliance:** <PCI, HIPAA, GDPR, data residency>

## 11. Non-functional
- **Expected throughput / latency budget:**
- **Availability / DR:**

## 12. Open questions / assumptions
- <list TBDs and assumptions to confirm>

# Requirements: Giza-SubmitInnovation

## 1. Overview
- **Proxy name:** Giza-SubmitInnovation
- **Owner / stakeholder:** TBD
- **Summary:** Issues OAuth 2.0 client credentials access tokens and accepts innovation submissions for forwarding to SharePoint forms.
- **Status / target date:** Draft

## 2. Platform (decides the allowed policy set)
- **Target product:** Apigee X / hybrid
- **Org / environments:** TBD
- **Environment group / hostnames (X):** TBD

## 3. API contract
- **Base path / version:** `/giza/submit-innovation`
- **OpenAPI spec:** TBD
- **Operations:**
  - `POST /token` generates OAuth 2.0 client credentials tokens.
  - `POST /submit` validates JSON, converts it to XML, and sends it to SharePoint.

## 4. Consumers & authentication
- **Consumer types:** TBD
- **Auth model:** OAuth 2.0 client credentials. `/token` issues tokens; `/submit` requires `Authorization: Bearer <token>`.
- **API products / app onboarding:** TBD

## 5. Traffic management
- **Rate limits (Quota):** TBD
- **Spike protection (SpikeArrest):** TBD
- **Caching:** None in proxy.

## 6. Backends / targets
- **Target systems:** TargetServer named `sharepoint`.
- **Target auth:** TBD; no backend credentials are committed in the bundle.
- **Timeouts / retries:** TBD

## 7. Mediation & transformation
- **Request/response transforms:** JSON request is validated, wrapped under `InnovationSubmission`, converted to XML, and posted to `/forms/{form_id}`.
- **Validation:** JSON threat protection plus JavaScript field validation.

## 8. Error contract
- **Standard error shape:** `{"status":"error","code":"...","message":"...","correlationId":"...","details":[]}`
- **Status code mapping:** validation errors return 400; OAuth failures return Apigee OAuth policy errors normalized by the default fault rule; unknown paths return 404; unexpected faults return 500.
- **What must NOT be exposed:** backend hostnames, stack traces, secrets, client secret, access token values, PII beyond caller-submitted validation field names.

## 9. Logging, analytics, monitoring
- **Custom data to capture:** TBD
- **Logging targets:** TBD
- **Alerts / SLOs:** TBD

## 10. Security & compliance
- **Secrets handling:** Form id comes from KVM map `Giza-SubmitInnovation`, key `form_id`. Backend credentials must be held outside committed XML.
- **Data classification / PII:** Submission includes submitter identity fields.
- **Compliance:** TBD

## 11. Non-functional
- **Expected throughput / latency budget:** TBD
- **Availability / DR:** TBD

## 12. Open questions / assumptions
- Exact submission fields were not provided. The current required fields are `title`, `description`, `submitterName`, and `submitterEmail`.
- SharePoint target URL is represented by an environment TargetServer named `sharepoint`.
- The KVM map name is exactly `Giza-SubmitInnovation`; the form id key is `form_id`.

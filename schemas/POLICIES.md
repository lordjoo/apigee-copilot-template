# Apigee policy availability matrix (Apigee X / hybrid vs Apigee Edge)

This matrix maps every policy schema in this repo to its availability and source file.
Schemas are organized under `policy/` into three folders:

| Folder | Meaning |
| --- | --- |
| `policy/common/` | Policy is available in **both** Apigee Edge and Apigee X / hybrid |
| `policy/edge/`   | Policy is **Apigee Edge only** |
| `policy/x/`      | Policy is **Apigee X / hybrid only** |

Catalog (index) schemas at the repo root:

| Index | Contents |
| --- | --- |
| `all_policies.xsd`       | Superset — `common` + `edge` + `x` |
| `all_policies_edge.xsd`  | Apigee Edge — `common` + `edge` |
| `all_policies_x.xsd`     | Apigee X / hybrid — `common` + `x` |

> The combined index schemas are **catalogs**, not strictly-valid composite schemas: each
> policy `.xsd` is self-contained and re-declares shared base types (`stepDefinitionBean`,
> `leafBean`, etc.), so a strict parser sees duplicate global types when they are pulled
> together. Validate an individual policy element against its own `.xsd` file. This matches
> the original convention of the pre-split `all_policies.xsd`.

## Available in both (`policy/common/`)

| Policy element(s) | Schema file |
| --- | --- |
| AccessControl | `common/access_control.xsd` |
| AccessEntity | `common/access_entity.xsd` |
| AssignMessage | `common/assign_message.xsd` |
| BasicAuthentication | `common/basic_authentication.xsd` |
| LookupCache, PopulateCache, InvalidateCache, ResponseCache | `common/cache.xsd` |
| ExtractVariables | `common/extract_variables.xsd` |
| FlowCallout | `common/flow_callout.xsd` |
| GraphQL | `common/graphql.xsd` |
| HMAC | `common/hmac.xsd` |
| JavaCallout | `common/java_callout.xsd` |
| JavaScript | `common/java_script.xsd` |
| JSONThreatProtection | `common/json_threat_protection.xsd` |
| JSONToXML | `common/json_to_xml.xsd` |
| GenerateJWT, VerifyJWT, DecodeJWT, GenerateJWS, VerifyJWS, DecodeJWS | `common/jwt.xsd` |
| KeyValueMapOperations | `common/keyvaluemap-operations.xsd` |
| MessageLogging | `common/message_logging.xsd` |
| SOAPMessageValidation (MessageValidation) | `common/message_validation.xsd` |
| MonetizationLimitsCheck | `common/monetization_limits_check.xsd` |
| OASValidation | `common/oas_validation.xsd` |
| OAuthV2, VerifyAPIKey, GetOAuthV2Info, SetOAuthV2Info, DeleteOAuthV2Info, GetAPIProduct | `common/oauth_v2_verify_api_key.xsd` |
| Quota, SpikeArrest, ResetQuota | `common/quota_spike_ratelimit.xsd` |
| RaiseFault | `common/raise_fault.xsd` |
| RegularExpressionProtection | `common/regular_expression_protection.xsd` |
| RevokeOAuthV2 | `common/revoke_oauth_v2.xsd` |
| GenerateSAMLAssertion, ValidateSAMLAssertion | `common/saml.xsd` |
| Script (Python) | `common/script.xsd` |
| ServiceCallout | `common/service_callout.xsd` |
| XMLThreatProtection | `common/xml_threat_protection.xsd` |
| XMLToJSON | `common/xml_to_json.xsd` |
| XSL (XSLTransform) | `common/xsl.xsd` |

## Apigee Edge only (`policy/edge/`)

| Policy element(s) | Schema file | Notes |
| --- | --- | --- |
| ConcurrentRatelimit | `edge/concurrent_ratelimit.xsd` | Private Cloud / on-prem only; no Apigee X equivalent. Extracted from the quota schema during the split. |
| LDAP | `edge/ldap.xsd` | No dedicated Apigee X policy. |
| OAuthV1, GetOAuthV1Info, DeleteOAuthV1Info | `edge/oauth_v1.xsd` | Legacy OAuth 1.0a; not in Apigee X. |
| StatisticsCollector | `edge/statistics_collector.xsd` | Replaced by the DataCapture policy in Apigee X. |

## Apigee X / hybrid only (`policy/x/`)

| Policy element(s) | Schema file | Notes |
| --- | --- | --- |
| AssertCondition | `x/assert_condition.xsd` | |
| CORS | `x/cors.xsd` | Apigee Edge implements CORS via AssignMessage, not a dedicated policy. |
| DataCapture | `x/data_capture.xsd` | Successor to Edge's StatisticsCollector. |
| ParseDialogflowRequest, SetDialogflowResponse | `x/dialogflow.xsd` | Contact Center AI / Dialogflow webhooks. |
| ExternalCallout | `x/external_callout.xsd` | gRPC callout. Edge uses ExtensionCallout instead. |
| HTTPModifier | `x/http_modifier.xsd` | Lightweight AssignMessage alternative. |
| IntegrationCallout, SetIntegrationRequest | `x/integration.xsd` | Application Integration. |
| LLMTokenQuota | `x/llm_token_quota.xsd` | AI / GenAI add-on. |
| SanitizeUserPrompt, SanitizeModelResponse | `x/model_armor.xsd` | Model Armor (AI safety) add-on. |
| ParsePayload | `x/parse_payload.xsd` | e.g. JSON-RPC 2.0 / MCP. |
| PublishMessage | `x/publish_message.xsd` | Google Cloud Pub/Sub. |
| ReadPropertySet | `x/read_property_set.xsd` | |
| SemanticCacheLookup, SemanticCachePopulate | `x/semantic_cache.xsd` | AI semantic caching (Vertex AI). |
| TraceCapture | `x/trace_capture.xsd` | Distributed tracing variables. |
| VerifyIAM | `x/verify_iam.xsd` | Google Cloud IAM-based authorization. |

## Notable element-level differences within shared (`common/`) policies

These policies exist in both products but have some product-specific elements. The schemas
in `common/` are intentionally permissive supersets (most elements `minOccurs="0"`, string
types) so they validate proxies from either product. Key differences to be aware of:

- **MessageLogging** — Apigee X / hybrid adds a `<CloudLogging>` block (Google Cloud Logging)
  that Apigee Edge does not have; Edge syslog configuration differs in supported sub-elements.
- **Quota** — Apigee X supports `type="rollingwindow"`, `<EnforceOnly>`, and the
  `<AsynchronousConfiguration>` sync model; some Edge-specific distributed-counter behavior
  differs. (LLMTokenQuota is the X-only token-based variant — see `x/llm_token_quota.xsd`.)
- **ServiceCallout** — Apigee X supports `<LocalTargetConnection>` and Google authentication
  (`<Authentication>` / `GoogleIDToken` / `GoogleAccessToken`) on the target connection.
- **StatisticsCollector vs DataCapture** — analytics/custom-data collection is done with
  StatisticsCollector on Edge and the redesigned DataCapture policy on X.
- **OAuthV2** — both products share the schema; available grant-type/PKCE options and some
  operation attributes differ by product and release.

## Sources

Policy structures were validated against the official Apigee policy reference
(`cloud.google.com/apigee/docs/.../reference/policies/`) and the Apigee Edge reference
(`docs.apigee.com/api-platform/reference/policies/`). See the policy reference overview:
<https://cloud.google.com/apigee/docs/api-platform/reference/policies/reference-overview-policy>

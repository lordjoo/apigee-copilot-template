
## About the policy schemas

* Use the [policy reference docs](https://cloud.google.com/apigee/docs/api-platform/reference/policies/reference-overview-policy) as the primary source of information on using policies correctly.

* If you do try to use the schemas to build or validate policies, assume no element ordering in most cases even when the schema says ordering is required.

### Layout (Apigee X vs Apigee Edge)

Policy schemas live under `policy/` in three folders by product availability:

* `policy/common/` — policies available in **both** Apigee Edge and Apigee X / hybrid
* `policy/edge/` — **Apigee Edge only** policies (e.g. LDAP, OAuthV1, ConcurrentRatelimit, StatisticsCollector)
* `policy/x/` — **Apigee X / hybrid only** policies (e.g. CORS, ExternalCallout, DataCapture, the AI / Model Armor / Application Integration / Dialogflow policies)

Root-level catalog (index) schemas:

* `all_policies.xsd` — superset (`common` + `edge` + `x`)
* `all_policies_edge.xsd` — Apigee Edge catalog (`common` + `edge`)
* `all_policies_x.xsd` — Apigee X / hybrid catalog (`common` + `x`)

See [`POLICIES.md`](POLICIES.md) for the full per-policy availability matrix and notes on
element-level differences between Apigee X and Apigee Edge. Each policy `.xsd` is
self-contained, so validate an individual policy element against its own file; the combined
`all_policies*.xsd` files are catalogs rather than strictly-valid composite schemas.

### Proxy component schemas (`endpoints/`)

`endpoints/` holds authoring schemas for the non-policy bundle elements: `ProxyEndpoint`,
`TargetEndpoint`, `SharedFlow`, `APIProxy` (bundle manifest) and `SharedFlowBundle`. These are
self-contained and order-tolerant, and correct a flaw in `configuration/configuration_schemas.xsd`
(a required `namespace="##other"` wildcard that made real endpoints fail validation).

### Tooling, docs, and agents

- `../tools/` — the `apigee-policy` CLI: validate any policy/component XML against its schema,
  list valid roots, regenerate `../policies.json` and `../examples/`.
- `../docs/` — proxy lifecycle, development standards, conditions, message templates, and the
  JavaScript/Rhino runtime.
- `../AGENTS.md` — rules for AI agents authoring complete proxies (also usable as `CLAUDE.md`).

* On the [Update an API Proxy Revision management API call](http://docs.apigee.com/management/apis/post/organizations/%7Borg_name%7D/apis/%7Bapi_name%7D/revisions/%7Brevision_number%7D-0), be sure to set the `validate=true` query parameter. If the bundle isn't valid, you should get a list of errors back without a failed deployment.


## Ask the community

[![alt text](../images/apigee-community.png "Apigee Community is a great place to ask questions and find answers about developing API proxies. ")](https://community.apigee.com?via=github)

---

Copyright © 2018 Google Inc.

Licensed under the Apache License, Version 2.0 (the "License"); you may not use
this file except in compliance with the License. You may obtain a copy
of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

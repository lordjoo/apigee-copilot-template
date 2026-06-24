# Message templates & flow variables

**Message templates** let you inject flow-variable values into strings in many policy/endpoint
elements. **Flow variables** are the key/value context that policies read and write during a
request/response. Applies to **Apigee X / hybrid and Edge**; product differences are noted.

## Message template syntax

- Reference a variable by wrapping its name in **curly braces**: `{request.header.host}`.
- Mix literal text and variables: `Hello {request.queryparam.name}, your id is {client.id}`.
- Unresolved variables resolve to an empty string unless a default/`IgnoreUnresolvedVariables`
  applies. Some elements accept attributes:
  - `variablePrefix` / `variableSuffix` — change the delimiters from `{` `}` (e.g. to `%`).
  - `defaultVariableValue` — value to use when a referenced variable is unresolved.

```xml
<AssignMessage name="AM-Set">
  <Set>
    <Headers>
      <Header name="X-Request-Id">{messageid}</Header>
      <Header name="X-Greeting">Hi {request.queryparam.user}</Header>
    </Headers>
  </Set>
</AssignMessage>
```

Where templates work: `AssignMessage` (Set/Add/AssignVariable, Payload), `RaiseFault`,
`HTTPModifier` (X), `ServiceCallout`/target `<URL>`/`<Path>`, `MessageLogging`, `PublishMessage`,
Model Armor sources, and other policy fields documented as "message template" enabled.

## Message template functions

Functions may be nested and combined with variables. Common ones:

| Category | Functions |
| --- | --- |
| Identifiers / misc | `createUuid()`, `randomLong([min,max])`, `firstnonnull(a, b, ...)` |
| Encoding | `encodeBase64(s)`, `decodeBase64(s)`, `encodeHTML(s)` |
| Escaping | `escapeJSON(s)`, `escapeXML(s)`, `escapeXML11(s)` |
| String | `substring(s, start[, end])`, `replaceAll(s, regex, repl)`, `replaceFirst(s, regex, repl)`, `xeger(regex)` (generate a string matching a regex) |
| Hash (hex) | `md5Hex(s)`, `sha1Hex(s)`, `sha256Hex(s)`, `sha384Hex(s)`, `sha512Hex(s)` |
| Hash (base64) | `md5Base64(s)`, `sha1Base64(s)`, `sha256Base64(s)`, `sha512Base64(s)` |
| Time | `timeFormat(format, in, out)`, `timeFormatUTC(...)`, `timeFormatUTCMs(...)` |
| Parsing | `jsonPath(expr, json[, bool])`, `xPath(expr, xml[, ns...])` |

Example: `{createUuid()}`, `{sha256Hex(request.content)}`,
`{jsonPath('$.user.id', request.content, true)}`.

## Flow variables — scope & timing

Flow variables live in the **message context** for the life of one request/response round trip.
Scope is about **when** a variable is populated and in **which flow** it's meaningful:

- **Request-flow vars** (`request.*`, `proxy.*`, client/auth vars) are set as the request is
  received/processed.
- **Response-flow vars** (`response.*`) are only meaningful after a response exists.
- **Target vars** (`target.*`, `targetRequest`/`targetResponse`) exist only once a target call
  is made (target flow / after RouteRule).
- **Policy-produced vars** exist only **after** the producing policy runs (e.g. `verifyapikey.*`
  after VerifyAPIKey). Don't read them in an earlier Step.

### Most-used variables

| Variable | Meaning | Scope / available from | Notes |
| --- | --- | --- | --- |
| `request.verb` | HTTP method | request flow | |
| `request.uri`, `request.path`, `request.querystring` | request URI parts | request flow | |
| `request.header.NAME`, `request.queryparam.NAME`, `request.formparam.NAME` | inbound values | request flow | read/write |
| `request.content`, `response.content` | message body | resp.content in response flow | |
| `response.status.code`, `response.reason.phrase` | response status | response flow | |
| `message.*` | the message in the **current** flow (alias of request or response) | any flow | use when a policy should work in either flow |
| `proxy.pathsuffix` | path after the basepath | request flow | common in flow/RouteRule conditions |
| `proxy.basepath`, `proxy.url` | proxy address parts | request flow | |
| `client.ip`, `client.received.start.timestamp` | caller / timing | request flow | Edge also exposes `proxy.client.ip` |
| `target.url`, `target.received.start.timestamp`, `target.received.end.timestamp` | backend call | target/response flow | |
| `messageid` | unique id for the request | any | useful for correlation/logging |
| `current.flow.name`, `apiproxy.name`, `apiproxy.revision` | proxy identity | any | |
| `environment.name`, `organization.name` | deployment context | any | |
| `system.timestamp`, `system.uuid` | runtime info | any | |
| `verifyapikey.{policy}.*` | API key / app / product attrs | after VerifyAPIKey | e.g. `...apiproduct.name`, `...developer.email` |
| `oauthv2.{policy}.*` / `accesstoken.*` | token / scope info | after OAuthV2 | |
| `ratelimit.{policy}.*`, `quota.{policy}.*` | counters | after SpikeArrest/Quota | e.g. `ratelimit.Q.available.count` |

> This is a working subset. For the complete list, see the official **Variables reference**.

## Apigee X vs Edge
- The template syntax and function set are the same across products.
- Variable **availability differs in places**: some `client.*` / `proxy.client.*` and certain
  `system.*` / virtualhost variables exist only on Edge (gateway/VirtualHost concepts); X/hybrid
  adds variables tied to environment groups and Google-auth. When a variable might be product-
  specific, confirm against the product's Variables reference and prefer `message.*`/`request.*`
  which behave identically.

## Sources
- Message templates: <https://cloud.google.com/apigee/docs/api-platform/reference/message-template-intro>
- Variables reference (X): <https://cloud.google.com/apigee/docs/api-platform/reference/variables-reference>

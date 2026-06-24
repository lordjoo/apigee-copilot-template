# Conditions (flow & rule syntax)

Conditions are boolean expressions over flow variables that control whether a flow, step,
route, or fault rule executes. Same syntax on **Apigee X / hybrid and Edge**.

## Where conditions are used
- **Conditional flow:** `<Flow><Condition>…</Condition></Flow>` — run a flow only when it matches.
- **Step:** `<Step><Condition>…</Condition><Name>…</Name></Step>` — run a policy conditionally.
- **RouteRule:** `<RouteRule><Condition>…</Condition><TargetEndpoint>…</TargetEndpoint></RouteRule>`
  — pick a target (an empty/last RouteRule with no Condition is the default/fallthrough).
- **FaultRule / DefaultFaultRule:** match on error variables to shape error responses.

```xml
<Flow name="GetOrder">
  <Condition>(proxy.pathsuffix MatchesPath "/orders/*") and (request.verb = "GET")</Condition>
  <Request><Step><Name>OAS-1</Name></Step></Request>
</Flow>
```

## Structure

```
<operand> <operator> <literal>
```

- **Operands** are flow variables (unquoted, e.g. `request.verb`) or literals.
- **Literals**: strings in double quotes `"GET"`; numbers `400`; booleans `true`/`false`;
  `null`. Compare a variable to `null` to test absence.
- A bare boolean variable is itself a condition: `<Condition>isLoggedIn</Condition>`.

## Operators

Each operator has a **word form** (recommended for readability) and a symbol; they are
equivalent. Use whichever, but prefer word forms in committed proxies.

| Word form | Symbol | Meaning |
| --- | --- | --- |
| `Equals` / `Is` | `=` (`==`) | equal (case-sensitive) |
| `NotEquals` / `IsNot` | `!=` | not equal |
| `EqualsCaseInsensitive` | `:=` | equal, ignoring case |
| `GreaterThan` | `>` | numeric greater than |
| `GreaterThanOrEquals` | `>=` | |
| `LesserThan` | `<` | numeric less than |
| `LesserThanOrEquals` | `<=` | |
| `StartsWith` | `=\|` | string starts with |
| `Matches` / `Like` | `~` | glob match; `*` = zero or more chars |
| `MatchesPath` / `LikePath` | `~/` | URI path match; `*` = one segment, `**` = many |
| `JavaRegex` | `~~` | full `java.util.regex` regular expression |

### Logical operators & grouping
- `and` / `AND` / `&&`, `or` / `OR` / `||`, `not` / `NOT` / `!`.
- Use parentheses to group and to make precedence explicit:
  `((a = "x") or (a = "y")) and (b != "z")`.

## Pattern-matching notes
- **Matches (`~`)** — simple wildcard: `request.header.accept Matches "application/*"`.
- **MatchesPath (`~/`)** — designed for URL paths: `*` matches a single path segment, `**`
  matches one or more segments. `proxy.pathsuffix MatchesPath "/orders/*"` matches
  `/orders/123` but not `/orders/123/items`; use `/orders/**` for the latter.
- **JavaRegex (`~~`)** — full regex, anchored to the whole value:
  `request.verb ~~ "GET|POST"`. Follows `java.util.regex` rules (escape in XML as needed).

## Common examples

```xml
<!-- method + path -->
<Condition>(request.verb = "POST") and (proxy.pathsuffix MatchesPath "/orders")</Condition>

<!-- error handling: only on a specific fault -->
<Condition>(fault.name = "InvalidApiKey")</Condition>

<!-- response-based routing/logging -->
<Condition>(response.status.code >= 500)</Condition>

<!-- header presence / value (case-insensitive) -->
<Condition>(request.header.content-type := "application/json")</Condition>

<!-- regex on a query param -->
<Condition>(request.queryparam.id ~~ "^[0-9]+$")</Condition>

<!-- default RouteRule: no Condition, placed last -->
<RouteRule name="default"><TargetEndpoint>default</TargetEndpoint></RouteRule>
```

## Tips & gotchas
- Quote string literals with double quotes; don't quote variable operands.
- Equality is case-sensitive — use `EqualsCaseInsensitive` (`:=`) when needed.
- `proxy.pathsuffix` (not `request.path`) is the usual operand for flow/route matching, since it
  excludes the base path.
- Reading a policy-produced variable (e.g. `ratelimit.*`, `verifyapikey.*`) only works **after**
  that policy has executed.
- Order matters for RouteRules and FaultRules: the first matching rule wins; put the
  unconditional default last.

## Source
<https://cloud.google.com/apigee/docs/api-platform/reference/conditions-reference>

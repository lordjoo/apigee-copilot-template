# JavaScript policy & runtime (Rhino)

How the `Javascript` policy executes, what JavaScript dialect to write, and the objects
available. Applies to **Apigee X / hybrid and Edge** (same engine and object model).

## Engine: Mozilla Rhino (Java)

Apigee runs Javascript-policy code on the **Mozilla Rhino** engine embedded in the Java
message processor — **not** Node.js or V8. Apigee's Supported Software currently lists
**Rhino 1.7.x (1.7.12)**; treat the exact patch as runtime-dependent and verify for your org.

### Language level — target ES5
- **ES5 is fully supported.** Write ES5.
- Rhino 1.7.x adds *partial* ES2015 (e.g. `let`/`const`, template literals) but coverage is
  incomplete and version-dependent — **arrow functions, `class`, `Promise`, destructuring,
  generators, spread, `Map`/`Set` semantics, etc. are not reliable.** Do not assume ES6+.
- **No Node.js and no browser APIs:** no `require()`/npm modules, no `module.exports`, no
  `fetch`, `setTimeout`, `console`, `window`, `document`, `Buffer`, or filesystem. Use the
  Apigee object model below instead.

### Execution model
- Runs **synchronously** to completion within its Step; no threads, no async callbacks.
- `timeLimit` (ms) is a **required** attribute on the policy; if the script exceeds it the
  policy fails (`JavaScriptRuntimeError`). Default tooling value is `200`. Keep scripts short;
  avoid loops over large payloads.
- Each execution gets a fresh scope bound to the current message context. Do not rely on state
  persisting across requests (use cache/KVM for that).

## Object model (globals available to your script)

| Global | Purpose |
| --- | --- |
| `context` | The message context. `context.getVariable(name)`, `context.setVariable(name, value)`, `context.removeVariable(name)`. Child messages: `context.proxyRequest`, `context.proxyResponse`, `context.targetRequest`, `context.targetResponse`. Also `context.flow` (current flow name). |
| `request` / `response` | Shorthands for the message in the current flow. In a proxy flow they map to `context.proxyRequest`/`proxyResponse`; in a target flow to `context.targetRequest`/`targetResponse`. Properties: `.headers`, `.content`, `.queryParams`, `.formParams`, `.verb`, `.url`, `.method`, `.status` (response). |
| `crypto` | Hashing: `crypto.getSHA256()`, `getSHA1()`, `getSHA512()`, `getMD5()` (also 224/384). Then `.update(str)` and `.digest()` / `.digestHex()` / `.digestBase64()`. Also date helpers (`crypto.dateFormat`). |
| `httpClient` | Outbound HTTP from JS: `httpClient.get(url)` / `httpClient.send(request)` → an *exchange* object; `exchange.waitForComplete()`, `exchange.isSuccess()`, `exchange.isError()`, `exchange.getResponse()`. Prefer the `ServiceCallout` policy unless you specifically need JS-driven calls. |
| `print()` | Writes debug output to the Debug/Trace tool. |
| `properties` | Values from `<Property name="x">v</Property>` elements in the policy, e.g. `properties.x`. |

## Policy configuration

```xml
<Javascript name="JS-Format" timeLimit="200">
  <DisplayName>JS-Format</DisplayName>
  <Properties>
    <Property name="greeting">hello</Property>
  </Properties>
  <IncludeURL>jsc://lib-utils.js</IncludeURL>   <!-- loaded before main, in order -->
  <ResourceURL>jsc://format.js</ResourceURL>    <!-- the main script -->
</Javascript>
```

- Scripts live in `apiproxy/resources/jsc/` (referenced as `jsc://<file>.js`). `<IncludeURL>`
  may be repeated and loads dependencies *before* the main `<ResourceURL>`.
- Either provide a `<ResourceURL>` or inline `<Source>` (file is preferred).

## Best practices
- Reach for policies first (`ExtractVariables`, `AssignMessage`/`HTTPModifier`, `JSONToXML`).
  Use JS only when policies can't express the logic.
- Keep it ES5, small, and within `timeLimit`. No busy-waits or large in-memory transforms.
- Guard against missing variables (`var v = context.getVariable('x'); if (v) { ... }`).
- Use `crypto`/`httpClient` rather than re-implementing hashing/HTTP.
- Validate the policy: `node tools/dist/cli.js validate path/to/JS-Format.xml --target x`
  (note `timeLimit` is required — the schema enforces it).

## X vs Edge
- Same Rhino engine and object model. Edge surfaces output in the **Trace** tool; X/hybrid in
  the **Debug** tool — `print()` targets whichever is active.
- The `Javascript` policy is `common` (both products). It is distinct from the Edge-era Node.js
  "hosted targets"/Trireme feature, which is not the Javascript policy.

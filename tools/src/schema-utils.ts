import fs from "node:fs";
import path from "node:path";
import { XMLParser } from "fast-xml-parser";
import { POLICY_DIR, ENDPOINTS_DIR, FOLDERS, type Availability } from "./paths.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  isArray: (name) => ["xs:element", "xs:complexType"].includes(name),
});

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

interface ParsedSchema {
  /** global element name -> referenced type name */
  globalElements: Map<string, string>;
  /** complexType name -> base type name (via xs:extension) */
  typeBase: Map<string, string>;
}

export function parseSchemaFile(filePath: string): ParsedSchema {
  const xml = fs.readFileSync(filePath, "utf8");
  const doc = parser.parse(xml);
  const schema = doc["xs:schema"] ?? {};

  const globalElements = new Map<string, string>();
  for (const el of asArray<any>(schema["xs:element"])) {
    const name = el["@_name"];
    const type = el["@_type"];
    if (name && type) globalElements.set(name, stripNs(type));
  }

  const typeBase = new Map<string, string>();
  for (const ct of asArray<any>(schema["xs:complexType"])) {
    const name = ct["@_name"];
    if (!name) continue;
    const base = ct?.["xs:complexContent"]?.["xs:extension"]?.["@_base"];
    if (base) typeBase.set(name, stripNs(base));
  }
  return { globalElements, typeBase };
}

function stripNs(qname: string): string {
  const i = qname.indexOf(":");
  return i === -1 ? qname : qname.slice(i + 1);
}

/** Does the type's xs:extension chain reach `target` (e.g. stepDefinitionBean)? */
function chainReaches(typeName: string, typeBase: Map<string, string>, target: string): boolean {
  let cur: string | undefined = typeName;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    if (cur === target) return true;
    seen.add(cur);
    cur = typeBase.get(cur);
  }
  return false;
}

export interface PolicyEntry {
  /** policy / root element name, e.g. "AssignMessage" */
  name: string;
  rootElement: string;
  availability: Availability;
  /** repo-relative path to the schema file */
  schema: string;
  /** "policy" (a step policy) or "component" (proxy bundle element) */
  kind?: "policy" | "component";
}

/** Root elements of the proxy bundle components defined under schemas/endpoints/. */
const COMPONENT_ROOTS = new Set([
  "ProxyEndpoint",
  "TargetEndpoint",
  "SharedFlow",
  "APIProxy",
  "SharedFlowBundle",
]);

/**
 * A global element is a policy ROOT iff its type transitively extends
 * stepDefinitionBean (the base carrying name/continueOnError/enabled). This
 * excludes helper elements (FaultRule, CacheKey, Property, GenerateResponse, ...).
 */
export function findPolicyRoots(file: string, availability: Availability): PolicyEntry[] {
  const { globalElements, typeBase } = parseSchemaFile(file);
  const rel = path
    .relative(path.dirname(POLICY_DIR), file)
    .split(path.sep)
    .join("/"); // -> "policy/<folder>/<file>.xsd"
  const out: PolicyEntry[] = [];
  for (const [name, type] of globalElements) {
    if (!/^[A-Z]/.test(name)) continue; // skip lowercase helper beans
    if (type === "stepDefinitionBean") continue; // skip the abstract base element
    if (!chainReaches(type, typeBase, "stepDefinitionBean")) continue;
    out.push({ name, rootElement: name, availability, schema: rel, kind: "policy" });
  }
  return out;
}

/** Proxy bundle components (ProxyEndpoint, TargetEndpoint, ...) under schemas/endpoints/. */
export function buildComponents(): PolicyEntry[] {
  const out: PolicyEntry[] = [];
  if (!fs.existsSync(ENDPOINTS_DIR)) return out;
  for (const file of fs.readdirSync(ENDPOINTS_DIR).filter((f) => f.endsWith(".xsd"))) {
    const { globalElements } = parseSchemaFile(path.join(ENDPOINTS_DIR, file));
    for (const [name] of globalElements) {
      if (!COMPONENT_ROOTS.has(name)) continue;
      out.push({
        name,
        rootElement: name,
        availability: "common",
        schema: `endpoints/${file}`,
        kind: "component",
      });
    }
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

export function listSchemaFiles(availability: Availability): string[] {
  const dir = path.join(POLICY_DIR, availability);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".xsd"))
    .map((f) => path.join(dir, f));
}

export function buildManifest(): PolicyEntry[] {
  const entries: PolicyEntry[] = [];
  for (const folder of FOLDERS) {
    for (const file of listSchemaFiles(folder)) {
      entries.push(...findPolicyRoots(file, folder));
    }
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  return entries;
}

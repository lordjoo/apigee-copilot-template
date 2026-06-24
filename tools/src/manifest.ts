import fs from "node:fs";
import path from "node:path";
import { MANIFEST_PATH, SCHEMAS_DIR, type Availability } from "./paths.js";
import { buildManifest, buildComponents, type PolicyEntry } from "./schema-utils.js";

export interface Manifest {
  generatedFrom: string;
  description: string;
  counts: Record<string, number>;
  policies: PolicyEntry[];
  components: PolicyEntry[];
}

export function generate(): Manifest {
  const policies = buildManifest();
  const components = buildComponents();
  const counts: Record<string, number> = {
    total: policies.length,
    components: components.length,
  };
  for (const p of policies) counts[p.availability] = (counts[p.availability] ?? 0) + 1;
  return {
    generatedFrom: "schemas/policy/**/*.xsd + schemas/endpoints/**/*.xsd",
    description:
      "Source of truth for which Apigee policies and proxy components exist. availability: " +
      "'common' = Apigee X & Edge, 'edge' = Apigee Edge only, 'x' = Apigee X / hybrid only. " +
      "'policies' are step policies; 'components' are proxy bundle elements (ProxyEndpoint, " +
      "TargetEndpoint, SharedFlow, APIProxy, SharedFlowBundle). Validate XML against its " +
      "'schema' file. Do not use a root element that is not listed here — it does not exist.",
    counts,
    policies,
    components,
  };
}

export function writeManifest(): Manifest {
  const m = generate();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(m, null, 2) + "\n");
  return m;
}

export function loadManifest(): Manifest {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Manifest not found at ${MANIFEST_PATH}. Run: npm run gen:manifest`);
  }
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
}

const byRoot = new Map<string, PolicyEntry>();
export function entryForRoot(root: string): PolicyEntry | undefined {
  if (byRoot.size === 0) {
    const m = loadManifest();
    for (const p of [...m.policies, ...(m.components ?? [])]) byRoot.set(p.rootElement, p);
  }
  return byRoot.get(root);
}

export function schemaAbsPath(entry: PolicyEntry): string {
  return path.join(SCHEMAS_DIR, entry.schema);
}

export function availabilityAllowedFor(av: Availability, target: Availability): boolean {
  return av === "common" || av === target;
}

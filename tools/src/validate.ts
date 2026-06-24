import fs from "node:fs";
import { validateXML } from "xmllint-wasm";
import { entryForRoot, schemaAbsPath, availabilityAllowedFor } from "./manifest.js";
import type { Availability } from "./paths.js";

export interface ValidateResult {
  ok: boolean;
  rootElement?: string;
  policy?: string;
  availability?: Availability;
  errors: string[];
}

/** Find the first real element name (skip <?xml ?> and <!-- comments -->). */
export function detectRootElement(xml: string): string | undefined {
  const stripped = xml
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  const m = stripped.match(/^<\s*([A-Za-z_][\w.-]*)/);
  return m?.[1];
}

export async function validatePolicyXml(
  xml: string,
  opts: { target?: Availability; sourceName?: string } = {}
): Promise<ValidateResult> {
  const errors: string[] = [];
  const root = detectRootElement(xml);
  if (!root) {
    return { ok: false, errors: ["Could not find a root XML element."] };
  }
  const entry = entryForRoot(root);
  if (!entry) {
    return {
      ok: false,
      rootElement: root,
      errors: [
        `Unknown root element <${root}>: it is not in policies.json ` +
          `(neither a policy nor a proxy component). It likely does not exist ` +
          `(possible hallucination). Run \`apigee-policy list\` to see valid roots.`,
      ],
    };
  }
  if (opts.target && !availabilityAllowedFor(entry.availability, opts.target)) {
    errors.push(
      `<${root}> is ${entry.availability}-only and is NOT available in Apigee ` +
        `${opts.target === "x" ? "X / hybrid" : "Edge"}.`
    );
  }

  const xsd = fs.readFileSync(schemaAbsPath(entry), "utf8");
  try {
    const result = await validateXML({
      xml: [{ fileName: opts.sourceName ?? `${root}.xml`, contents: xml }],
      schema: [xsd],
    });
    if (!result.valid) {
      for (const e of result.errors ?? []) {
        errors.push(typeof e === "string" ? e : (e as any).message ?? JSON.stringify(e));
      }
      if ((result.errors ?? []).length === 0) errors.push("Schema validation failed.");
    }
  } catch (err: any) {
    // xmllint-wasm throws XmlLintException on validation failure in some versions.
    const raw = err?.message ?? String(err);
    for (const line of String(raw).split("\n")) {
      const t = line.trim();
      if (t) errors.push(t);
    }
  }

  return {
    ok: errors.length === 0,
    rootElement: root,
    policy: entry.name,
    availability: entry.availability,
    errors,
  };
}

export async function validateFile(
  file: string,
  opts: { target?: Availability } = {}
): Promise<ValidateResult> {
  const xml = fs.readFileSync(file, "utf8");
  return validatePolicyXml(xml, { ...opts, sourceName: file });
}

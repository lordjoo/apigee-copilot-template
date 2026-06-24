#!/usr/bin/env node
import { writeManifest, loadManifest } from "./manifest.js";
import { validateFile } from "./validate.js";
import { generateExamples, listExampleFiles } from "./examples.js";
import type { Availability } from "./paths.js";

function parseArgs(argv: string[]) {
  const files: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else files.push(a);
  }
  return { files, flags };
}

function asTarget(v: unknown): Availability | undefined {
  if (v === "x" || v === "edge") return v;
  if (v === "common") return undefined;
  if (typeof v === "string") {
    console.error(`Invalid --target "${v}". Use "x" or "edge".`);
    process.exit(2);
  }
  return undefined;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { files, flags } = parseArgs(rest);
  const target = asTarget(flags.target);

  switch (cmd) {
    case "gen-manifest": {
      const m = writeManifest();
      console.log(`Wrote policies.json — ${m.counts.total} policies`, m.counts);
      break;
    }
    case "list": {
      const m = loadManifest();
      const all = [...m.policies, ...(m.components ?? [])];
      const rows = all.filter((p) => !target || p.availability === "common" || p.availability === target);
      for (const p of rows) {
        const kind = p.kind === "component" ? "component" : "policy";
        console.log(`${p.rootElement.padEnd(28)} ${p.availability.padEnd(7)} ${kind.padEnd(10)} ${p.schema}`);
      }
      console.log(`\n${rows.length} entries${target ? ` available in Apigee ${target}` : ""}.`);
      break;
    }
    case "gen-examples": {
      const { written, failures, skipped } = await generateExamples();
      console.log(`Wrote ${written} example(s) under examples/.`);
      if (skipped.length) {
        console.log(
          `\nSkipped ${skipped.length} policy/policies with required children and no curated ` +
            `example (consult the schema file to author these):\n  ${skipped.join(", ")}`
        );
      }
      if (failures.length) {
        console.error(`\n${failures.length} CURATED example(s) failed schema validation (not written):`);
        for (const f of failures) console.error("  - " + f);
        process.exit(1);
      }
      break;
    }
    case "validate": {
      if (files.length === 0) {
        console.error("Usage: apigee-policy validate <file.xml ...> [--target x|edge]");
        process.exit(2);
      }
      let failed = 0;
      for (const f of files) {
        const r = await validateFile(f, { target });
        if (r.ok) {
          console.log(`PASS  ${f}  (<${r.rootElement}>, ${r.availability})`);
        } else {
          failed++;
          console.log(`FAIL  ${f}  (<${r.rootElement ?? "?"}>)`);
          for (const e of r.errors) console.log("        " + e);
        }
      }
      if (failed) {
        console.error(`\n${failed}/${files.length} file(s) failed.`);
        process.exit(1);
      }
      console.log(`\nAll ${files.length} file(s) valid.`);
      break;
    }
    case "check": {
      // CI: validate every committed example against its schema.
      const examples = listExampleFiles();
      let failed = 0;
      for (const f of examples) {
        const r = await validateFile(f);
        if (!r.ok) {
          failed++;
          console.log(`FAIL  ${f}`);
          for (const e of r.errors) console.log("        " + e);
        }
      }
      console.log(`Checked ${examples.length} example(s), ${failed} failed.`);
      if (failed) process.exit(1);
      break;
    }
    default:
      console.log(
        [
          "apigee-policy — ground AI agents on the Apigee policy schemas",
          "",
          "Commands:",
          "  validate <file.xml ...> [--target x|edge]   Validate policy XML against its schema",
          "  list [--target x|edge]                      List valid policies (and availability)",
          "  gen-manifest                                Regenerate policies.json from the XSDs",
          "  gen-examples                                Regenerate examples/ (validated)",
          "  check                                       Validate all committed examples (CI)",
        ].join("\n")
      );
      if (cmd && cmd !== "help" && cmd !== "--help") process.exit(2);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
// here = tools/src (tsx) or tools/dist (built); repo root is two levels up.
export const REPO_ROOT = path.resolve(here, "../..");
export const SCHEMAS_DIR = path.join(REPO_ROOT, "schemas");
export const POLICY_DIR = path.join(SCHEMAS_DIR, "policy");
export const ENDPOINTS_DIR = path.join(SCHEMAS_DIR, "endpoints");
export const MANIFEST_PATH = path.join(REPO_ROOT, "policies.json");
export const EXAMPLES_DIR = path.join(REPO_ROOT, "examples");

export type Availability = "common" | "edge" | "x";
export const FOLDERS: Availability[] = ["common", "edge", "x"];

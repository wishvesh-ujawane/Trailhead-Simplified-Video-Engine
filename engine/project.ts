import { existsSync, readFileSync } from "node:fs";
import { formatIssues } from "../src/lib/format-issues.ts";
import { parseProject, type ProjectSpec } from "../src/schema/project.ts";
import { PROJECT_FILE } from "./paths.ts";

// project.json: channel defaults merged into every video.json. Missing file = schema defaults.
export const readProjectRaw = (): unknown => {
  if (!existsSync(PROJECT_FILE)) return {};
  try {
    return JSON.parse(readFileSync(PROJECT_FILE, "utf8"));
  } catch (e) {
    throw new Error(`project.json is not valid JSON: ${(e as Error).message}`);
  }
};

export const loadProject = (): ProjectSpec => {
  const parsed = parseProject(readProjectRaw());
  if (!parsed.success) throw new Error(`project.json is invalid:\n  ${formatIssues(parsed.error).join("\n  ")}`);
  return parsed.data;
};

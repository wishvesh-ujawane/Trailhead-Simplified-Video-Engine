import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { VideoInput } from "../src/schema/video.ts";
import { VIDEOS_DIR } from "./paths.ts";
import { listSlugs } from "./videos.ts";

export const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");

const nextNumber = () => {
  const numbers = listSlugs()
    .map((s) => Number.parseInt(s.split("-")[0], 10))
    .filter((n) => Number.isFinite(n));
  return String((numbers.length ? Math.max(...numbers) : 0) + 1).padStart(3, "0");
};

const starter = (title: string): VideoInput => ({
  $schema: "../../schema/video.schema.json",
  title,
  scenes: [
    {
      type: "hook",
      id: "hook",
      kicker: "Salesforce in 60 seconds",
      headline: title,
      highlight: [],
      voiceover: `${title}. Here is what you need to know in under a minute.`,
    },
    {
      type: "bullets",
      id: "key-points",
      heading: "Key points",
      items: ["First point", "Second point", "Third point"],
      voiceover: "Replace these three points with the real lesson. Keep each one short and clear.",
    },
    {
      type: "cta",
      id: "cta",
      voiceover: "Follow Trailhead Simplified for more Salesforce tips.",
    },
  ],
  publish: { caption: "", hashtags: ["salesforce", "trailhead", "salesforcetips"] },
});

const scriptTemplate = (title: string) => `# ${title}

> Source notes for this video. The engine renders \`video.json\`; this file is for humans.

## Goal
- What should the viewer be able to do after 60 seconds?

## Sources / references
-

## Assets used
- \`assets/\` - screenshots, diagrams (reference them from image scenes)
- \`audio/\` - one voiceover file per scene id (\`<scene-id>.wav|mp3|m4a\`) and optional music

## Review checklist
- [ ] English only, technically accurate
- [ ] Hook in first 3 seconds
- [ ] 30-60 seconds (\`npm run validate\`)
- [ ] Voiceover recorded or generated (\`npm run voice\`)
- [ ] Rendered and watched once on a phone
`;

export const createVideo = (title: string) => {
  const clean = title.trim();
  if (!clean) throw new Error('Usage: npm run new -- "Video title"');
  const slug = `${nextNumber()}-${slugify(clean) || "video"}`;
  const dir = path.join(VIDEOS_DIR, slug);
  if (existsSync(dir)) throw new Error(`${dir} already exists.`);

  for (const sub of ["audio", "assets"]) {
    mkdirSync(path.join(dir, sub), { recursive: true });
    writeFileSync(path.join(dir, sub, ".gitkeep"), "");
  }
  writeFileSync(path.join(dir, "video.json"), `${JSON.stringify(starter(clean), null, 2)}\n`);
  writeFileSync(path.join(dir, "script.md"), scriptTemplate(clean));
  return { slug, dir };
};

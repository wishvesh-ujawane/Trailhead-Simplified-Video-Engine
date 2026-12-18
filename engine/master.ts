// Loudness mastering for rendered videos: two-pass EBU R128 loudnorm with Remotion's bundled FFmpeg
// (offline). The video stream is copied untouched; only the audio is re-encoded.
import { renameSync, rmSync } from "node:fs";
import { RenderInternals } from "@remotion/renderer";

// Platform target -14 LUFS (STYLE.md); -1.5 dBTP leaves headroom for AAC overshoot so the file stays <= -1 dBTP.
export const LOUDNESS = { integrated: -14, truePeak: -1.5, range: 11 } as const;

type Measured = {
  input_i: string;
  input_tp: string;
  input_lra: string;
  input_thresh: string;
  target_offset: string;
};

export const ffmpeg = async (args: string[]) => {
  const result = await RenderInternals.callFf({
    bin: "ffmpeg",
    args,
    indent: false,
    logLevel: "error",
    binariesDirectory: null,
    cancelSignal: undefined,
  });
  return result.stderr;
};

export const masterLoudness = async (mp4: string) => {
  const target = `I=${LOUDNESS.integrated}:TP=${LOUDNESS.truePeak}:LRA=${LOUDNESS.range}`;
  const log = await ffmpeg(["-hide_banner", "-i", mp4, "-vn", "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"]);
  const json = log.slice(log.lastIndexOf("{"), log.lastIndexOf("}") + 1);
  const m = JSON.parse(json) as Measured;
  if (!Number.isFinite(Number(m.input_i))) return null; // silent video: nothing to master

  const tmp = mp4.replace(/\.mp4$/i, ".mastering.mp4");
  const filter =
    `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}` +
    `:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  try {
    await ffmpeg([
      "-hide_banner", "-y", "-i", mp4,
      "-map", "0:v:0", "-map", "0:a:0",
      "-c:v", "copy",
      "-af", filter, "-ar", "48000",
      "-c:a", "aac", "-b:a", "192k",
      "-movflags", "+faststart",
      tmp,
    ]);
    renameSync(tmp, mp4);
  } finally {
    rmSync(tmp, { force: true });
  }
  return { before: Number(m.input_i), after: LOUDNESS.integrated };
};

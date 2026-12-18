import { Audio } from "@remotion/media";
import { useMemo } from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  type CalculateMetadataFunction,
} from "remotion";
import { Background } from "../components/Background";
import { BrandHeader } from "../components/BrandHeader";
import { Captions } from "../components/Captions";
import { ProgressBar } from "../components/ProgressBar";
import { StepChip } from "../components/StepChip";
import { buildCaptionPages } from "../lib/captions";
import { mediaPath, type VideoMeta } from "../lib/meta";
import { buildSfxEvents } from "../lib/sfx";
import { buildTimeline } from "../lib/timing";
import { SceneRenderer } from "../scenes/SceneRenderer";
import type { VideoSpec } from "../schema/video";

export type ShortVideoProps = {
  slug: string;
  spec: VideoSpec;
  meta: VideoMeta;
};

export const calculateShortVideoMetadata: CalculateMetadataFunction<ShortVideoProps> = ({
  props,
}) => {
  const timeline = buildTimeline(props.spec, props.meta);
  return { durationInFrames: timeline.durationInFrames, fps: timeline.fps };
};

export const ShortVideo: React.FC<ShortVideoProps> = ({ slug, spec, meta }) => {
  const frame = useCurrentFrame();
  const timeline = useMemo(() => buildTimeline(spec, meta), [spec, meta]);
  const pages = useMemo(
    () => (spec.captions ? buildCaptionPages(timeline, spec.captionPages) : []),
    [spec.captions, spec.captionPages, timeline],
  );
  const sfx = useMemo(() => buildSfxEvents(timeline), [timeline]);

  // The CTA scene shows the big logo, so fade the small header out there.
  const headerOpacity = Math.min(
    1,
    ...timeline.scenes
      .filter((s) => s.scene.type === "cta")
      .map((s) => interpolate(frame, [s.from, s.from + 8], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })),
  );

  const musicVolume = spec.music?.volume ?? 0;
  const fadeFrames = timeline.fps;

  return (
    <AbsoluteFill>
      <Background />
      {timeline.scenes.map((item) => (
        <Sequence
          key={item.scene.id}
          name={`${item.index + 1}. ${item.scene.type} - ${item.scene.id}`}
          from={item.from}
          durationInFrames={item.durationInFrames}
          premountFor={timeline.fps}
        >
          <SceneRenderer item={item} slug={slug} meta={meta} fps={timeline.fps} />
        </Sequence>
      ))}
      {timeline.scenes.map((item) =>
        item.voice?.src ? (
          <Sequence
            key={`voice-${item.scene.id}`}
            name={`voice - ${item.scene.id}`}
            from={item.voice.startFrame}
            durationInFrames={item.from + item.durationInFrames - item.voice.startFrame}
            layout="none"
          >
            <Audio src={staticFile(item.voice.src)} />
          </Sequence>
        ) : null,
      )}
      {sfx.map((event, i) => (
        <Sequence
          key={`sfx-${event.sceneId}-${i}`}
          name={`sfx - ${event.file}`}
          from={event.frame}
          layout="none"
        >
          <Audio src={staticFile(mediaPath(slug, "audio", ...event.file.split("/")))} volume={event.volume} />
        </Sequence>
      ))}
      {meta.music ? (
        <Audio
          src={staticFile(meta.music.src)}
          loop
          volume={(f) =>
            interpolate(
              f,
              [0, fadeFrames, timeline.durationInFrames - fadeFrames, timeline.durationInFrames],
              [0, musicVolume, musicVolume, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )
          }
        />
      ) : null}
      <BrandHeader opacity={headerOpacity} />
      <StepChip timeline={timeline} opacity={headerOpacity} />
      <ProgressBar />
      {pages.length > 0 ? <Captions pages={pages} /> : null}
    </AbsoluteFill>
  );
};

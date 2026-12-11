import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { CodeBlock } from "../components/CodeBlock";
import { SceneFrame } from "../components/SceneFrame";
import type { SceneProps } from "./types";

export const CodeScene: React.FC<SceneProps<"code">> = ({ scene, durationInFrames, meta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = scene.code.split("\n").length;
  const start = scene.title ? 14 : 6;
  // Type the code in during the first half of the scene.
  const framesPerLine = Math.max(2, Math.min(8, Math.floor((durationInFrames * 0.5) / lines)));
  const captionAt = start + lines * framesPerLine + 10;

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={32}>
      {scene.title ? <AnimatedWords text={scene.title} fontSize={64} /> : null}
      <CodeBlock
        code={scene.code}
        language={scene.language}
        fileName={scene.fileName}
        highlighted={meta.code[scene.id]}
        highlightLines={scene.highlightLines}
        startFrame={start}
        framesPerLine={framesPerLine}
      />
      {scene.caption ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, captionAt), 20),
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 36,
            lineHeight: 1.35,
            color: COLORS.mint,
          }}
        >
          {scene.caption}
        </div>
      ) : null}
    </SceneFrame>
  );
};

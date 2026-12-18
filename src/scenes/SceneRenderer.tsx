import type { TimelineScene } from "../lib/timing";
import type { VideoMeta } from "../lib/meta";
import { BreakdownScene } from "./BreakdownScene";
import { BridgeScene } from "./BridgeScene";
import { BulletsScene } from "./BulletsScene";
import { ChatScene } from "./ChatScene";
import { CodeScene } from "./CodeScene";
import { CompareScene } from "./CompareScene";
import { CounterScene } from "./CounterScene";
import { CtaScene } from "./CtaScene";
import { FlowScene } from "./FlowScene";
import { HookScene } from "./HookScene";
import { ImageScene } from "./ImageScene";
import { QuestionScene } from "./QuestionScene";
import { RevealScene } from "./RevealScene";
import { TitleScene } from "./TitleScene";

// To add a scene type: extend src/schema/video.ts, create the component, add a case here.
export const SceneRenderer: React.FC<{
  readonly item: TimelineScene;
  readonly slug: string;
  readonly meta: VideoMeta;
  readonly fps: number;
}> = ({ item, slug, meta, fps }) => {
  const common = {
    durationInFrames: item.durationInFrames,
    voice: item.voice
      ? {
          startFrame: item.voice.startFrame - item.from,
          durationInFrames: item.voice.durationInFrames,
          words: item.voice.words,
          fps,
        }
      : null,
    slug,
    meta,
  };
  const { scene } = item;
  switch (scene.type) {
    case "hook":
      return <HookScene scene={scene} {...common} />;
    case "title":
      return <TitleScene scene={scene} {...common} />;
    case "bullets":
      return <BulletsScene scene={scene} {...common} />;
    case "compare":
      return <CompareScene scene={scene} {...common} />;
    case "code":
      return <CodeScene scene={scene} {...common} />;
    case "question":
      return <QuestionScene scene={scene} {...common} />;
    case "image":
      return <ImageScene scene={scene} {...common} />;
    case "breakdown":
      return <BreakdownScene scene={scene} {...common} />;
    case "chat":
      return <ChatScene scene={scene} {...common} />;
    case "cta":
      return <CtaScene scene={scene} {...common} />;
    case "bridge":
      return <BridgeScene scene={scene} {...common} />;
    case "counter":
      return <CounterScene scene={scene} {...common} />;
    case "flow":
      return <FlowScene scene={scene} {...common} />;
    case "reveal":
      return <RevealScene scene={scene} {...common} />;
  }
};

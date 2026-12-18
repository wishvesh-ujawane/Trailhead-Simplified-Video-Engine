import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { Icon } from "../components/Icon";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

type FlowNode = SceneProps<"flow">["scene"]["nodes"][number];
type Versus = NonNullable<SceneProps<"flow">["scene"]["versus"]>;

const CANVAS_HEIGHT = 540;
const CONNECTOR = 44;
const LINE_PITCH = 34;
const PANEL_GAP = 28;
const FRAMES_PER_LINE = 2;
const VISIBLE_LINES = Math.floor((CANVAS_HEIGHT - 120) / LINE_PITCH);
const INDENTS = [0, 1, 2, 2, 1, 2, 3, 2, 1, 0];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const NodeShape: React.FC<{ readonly node: FlowNode }> = ({ node }) => {
  if (node.kind === "decision") {
    return (
      <div style={{ width: 84, height: 84, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 60,
            height: 60,
            transform: "rotate(45deg)",
            borderRadius: 10,
            background: COLORS.navy,
            border: `4px solid ${COLORS.blueLight}`,
          }}
        />
      </div>
    );
  }
  const start = node.kind === "start";
  return (
    <div
      style={{
        width: 84,
        height: 84,
        borderRadius: start ? 42 : 22,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: start ? COLORS.green : COLORS.blue,
        border: `4px solid ${start ? COLORS.mint : COLORS.blueLight}`,
      }}
    >
      <Icon name={start ? "bolt" : "list"} size={44} color={start ? COLORS.mint : COLORS.white} />
    </div>
  );
};

// Sentence lines of the verdict; the highlighted phrase gets a mint marker sweep.
const Verdict: React.FC<{
  readonly text: string;
  readonly highlight?: string;
  readonly at: number;
}> = ({ text, highlight, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sweep = interpolate(frame, [at + 10, at + 20], [0, 1], clamp);
  const lines = text.split(/(?<=[.!?])\s+/);

  return (
    <div
      style={{
        ...enterUp(springAt(frame, fps, at, 14), 30),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        fontFamily: FONTS.heading,
        fontWeight: 700,
        fontSize: 72,
        lineHeight: 1.2,
        color: COLORS.white,
        textAlign: "center",
      }}
    >
      {lines.map((line) => {
        const i = highlight ? line.indexOf(highlight) : -1;
        if (!highlight || i === -1) return <div key={line}>{line}</div>;
        return (
          <div key={line}>
            {line.slice(0, i)}
            <span style={{ position: "relative", display: "inline-block", padding: "0 10px" }}>
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  top: "8%",
                  height: "92%",
                  width: `${sweep * 100}%`,
                  borderRadius: 12,
                  background: COLORS.mint,
                }}
              />
              <span style={{ position: "relative", color: sweep > 0.5 ? COLORS.night : undefined }}>{highlight}</span>
            </span>
            {line.slice(i + highlight.length)}
          </div>
        );
      })}
    </div>
  );
};


// Placeholder code that "types" one line every few frames (scrolling once the panel is full),
// with a line counter, and freezes at `stopAt`.
const CodePanel: React.FC<{
  readonly versus: Versus;
  readonly typeAt: number;
  readonly stopAt: number;
  readonly focus: number;
}> = ({ versus, typeAt, stopAt, focus }) => {
  const frame = useCurrentFrame();
  const elapsed = Math.min(frame, stopAt) - typeAt;
  const typed = elapsed < 0 ? 0 : Math.floor(elapsed / FRAMES_PER_LINE) + 1;
  const partial = elapsed < 0 || frame >= stopAt ? 1 : ((elapsed % FRAMES_PER_LINE) + 1) / FRAMES_PER_LINE;
  const first = Math.max(0, typed - VISIBLE_LINES);
  const typing = frame >= typeAt && frame < stopAt;

  return (
    <>
      <div
        style={{
          padding: "18px 24px",
          borderBottom: `2px solid ${COLORS.panelBorder}`,
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          fontFamily: FONTS.body,
          fontWeight: 700,
          fontSize: 28,
          color: COLORS.muted,
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: COLORS.blueLight }}>{versus.fileName ?? versus.label}</span>
        <span style={{ fontVariantNumeric: "tabular-nums", opacity: 1 - focus }}>{`${typed} lines`}</span>
      </div>
      <div style={{ position: "relative", flex: 1, overflow: "hidden", padding: "20px 24px" }}>
        {Array.from({ length: typed - first }, (_, j) => {
          const i = first + j;
          const k = i % versus.lines;
          const last = i === typed - 1;
          const width = 35 + random(`apex-${k}`) * 50;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", height: LINE_PITCH, paddingLeft: INDENTS[k % 10] * 22 }}>
              <div
                style={{
                  height: 14,
                  width: `${width * (last ? partial : 1)}%`,
                  borderRadius: 7,
                  background: k % 4 === 0 ? `${COLORS.blueLight}99` : `${COLORS.muted}55`,
                }}
              />
              {last && typing ? (
                <div style={{ width: 12, height: 28, marginLeft: 6, borderRadius: 2, background: COLORS.white }} />
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
};

export const FlowScene: React.FC<SceneProps<"flow">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = scene.nodes.length;
  const { versus, question } = scene;
  const at = (keyword: string | undefined, fallback: number) => cueFrame(scene.voiceover, voice, keyword, fallback);

  const questionAt = question ? at(question.cue, 0) : 0;
  const typeAt = versus ? Math.max(questionAt + 6, at(versus.cue, Math.round(durationInFrames * 0.2))) : 0;
  const focusAt = Math.max(versus ? typeAt + 12 : 8 + n * 8 + 4, at(scene.focusCue, Math.round(durationInFrames * 0.4)));
  const buildAt = versus ? Math.max(focusAt + 6, at(scene.buildCue, focusAt + 10)) : 8;
  const nodeAt = (i: number) => (versus ? buildAt + i * 6 : 8 + i * 8);
  const verdictAt = Math.max(nodeAt(n) + 4, at(scene.verdictCue, Math.round(durationInFrames * 0.7)));

  const grid = interpolate(frame, [0, 8], [0, 1], clamp);
  const focus = springAt(frame, fps, focusAt, 14);
  // With a code panel the Flow only exists once the code "loses"; without one it is there from the start.
  const share = versus ? focus : 1;
  const shake = versus && frame >= focusAt && frame < focusAt + 8 ? (random(`reject-${frame}`) - 0.5) * 36 : 0;

  return (
    <>
      <AbsoluteFill
        style={{
          opacity: grid,
          backgroundColor: `${COLORS.navy}55`,
          backgroundImage: `linear-gradient(${COLORS.blue}2E 2px, transparent 2px), linear-gradient(90deg, ${COLORS.blue}2E 2px, transparent 2px)`,
          backgroundSize: "72px 72px",
          backgroundPosition: `0px ${-frame * 0.5}px`,
        }}
      />
      <SceneFrame durationInFrames={durationInFrames} gap={40}>
        {scene.heading ? <AnimatedWords text={scene.heading} fontSize={64} /> : null}
        {question ? (
          <div
            style={{
              ...enterUp(springAt(frame, fps, questionAt, 14), 50),
              padding: "24px 32px",
              borderRadius: 28,
              background: `linear-gradient(135deg, ${COLORS.navy}, ${COLORS.panel})`,
              border: `3px solid ${COLORS.blue}`,
              boxShadow: `0 0 50px ${COLORS.blue}44`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 26,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: COLORS.blueLight,
              }}
            >
              {question.label}
            </div>
            <div style={{ marginTop: 6, fontFamily: FONTS.heading, fontWeight: 700, fontSize: 52, lineHeight: 1.2, color: COLORS.white }}>
              {`\u201C${question.text}\u201D`}
            </div>
          </div>
        ) : null}
        <div style={{ display: "flex", height: CANVAS_HEIGHT }}>
          <div
            style={{
              flex: `${0.001 + 1.25 * share} 1 0`,
              minWidth: 0,
              marginRight: versus ? PANEL_GAP * share : 0,
              opacity: versus ? Math.min(1, share * 1.4) : 1,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 32,
              background: `${COLORS.panel}E6`,
              border: `3px solid ${focus > 0.05 ? COLORS.mint : COLORS.panelBorder}`,
              boxShadow: `0 0 ${60 * focus}px ${COLORS.mint}55`,
            }}
          >
            {scene.nodes.map((node, i) => {
              const p = springAt(frame, fps, nodeAt(i), 12);
              return (
                <div key={`${i}-${node.label}`} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  {i > 0 ? (
                    <div style={{ width: 4, height: CONNECTOR, background: COLORS.panelBorder }}>
                      <div
                        style={{
                          width: 4,
                          height: CONNECTOR * interpolate(frame, [nodeAt(i - 1) + 2, nodeAt(i)], [0, 1], clamp),
                          background: COLORS.blueLight,
                        }}
                      />
                    </div>
                  ) : null}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                      opacity: Math.min(1, p * 1.5),
                      transform: `scale(${0.6 + p * 0.4})`,
                    }}
                  >
                    <NodeShape node={node} />
                    <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 32, color: COLORS.white, whiteSpace: "nowrap" }}>
                      {node.label}
                    </div>
                  </div>
                </div>
              );
            })}
            <div
              style={{
                marginTop: 20,
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 28,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: COLORS.mint,
                opacity: springAt(frame, fps, nodeAt(n), 14),
              }}
            >
              Flow
            </div>
          </div>
          {versus ? (
            <div
              style={{
                flex: `${interpolate(focus, [0, 1], [1, 0.8])} 1 0`,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                borderRadius: 32,
                overflow: "hidden",
                background: "#0E1626",
                border: `2px solid ${COLORS.panelBorder}`,
                opacity: (1 - focus * 0.6) * springAt(frame, fps, Math.max(0, typeAt - 8), 14),
                filter: `grayscale(${focus})`,
                transform: `translateX(${shake}px) scale(${1 - focus * 0.04})`,
              }}
            >
              <CodePanel versus={versus} typeAt={typeAt} stopAt={focusAt} focus={focus} />
            </div>
          ) : null}
        </div>
        <Verdict text={scene.verdict} highlight={scene.verdictHighlight} at={verdictAt} />
      </SceneFrame>
    </>
  );
};

# Intro to Agentforce

> Source notes for this video. The engine renders `video.json`; this file is for humans.
> Faceless explainer: animated scenes + voiceover. Style follows [STYLE.md](../../STYLE.md),
> except the "face on screen" rules (this video is faceless on purpose).

## Goal
- A beginner understands what Agentforce is, the three parts of an agent (subagents, instructions,
  actions), sees one agent conversation end to end, and knows how to try it for free.

## Script (48.8 s with the ElevenLabs draft voice)
Audio tags in brackets direct the AI voice's delivery; they are not spoken or captioned.

| Scene | Type | Voiceover | Sound effects |
|-------|------|-----------|---------------|
| `hook` | hook | [curious] Chatbots answer questions. [excited] Agents get the work done. | whoosh at start |
| `what` | title | Agentforce lets you build AI agents that take action inside Salesforce, on your own data. | |
| `anatomy` | breakdown | Every agent has three parts. Subagents are the jobs it handles. Instructions say how it behaves. And actions are its tools, like Flows, Apex and prompt templates. | pop on each part |
| `demo` | chat | A customer asks, [curious] where is my order? The agent picks the right subagent, runs a Flow, and replies with real data. | click, tick, tick, reply chime |
| `trust` | bullets | It respects your permissions, runs through the Einstein Trust Layer, and can hand off to a human. | whoosh at start |
| `start` | bullets | [excited] Try it free! Sign up for a Developer Edition org, turn on Agentforce, and open Agentforce Builder. | |
| `cta` | cta | [warmly] Follow Trailhead Simplified for more. | click on Follow |

## Audio
- **Draft voice:** ElevenLabs *Liam - Energetic, Social Media Creator* (`TX3LPaxmHKxFdv7VOQHJ`),
  model `eleven_v4`, stability 0.5, seed 7. ElevenLabs free plan = **non-commercial**: before
  publishing, replace it with your own recording (same file names in `audio/`) or upgrade the plan.
- **Music:** "Inspiration" from FreePD.com (public domain, CC0; FreePD category "upbeat"), archived
  at <https://archive.org/details/abook-music-freepd-cc0>. Saved as `audio/music-inspiration.mp3`
  (first 90 s, loudness-normalised to -14 LUFS), played at volume 0.035 (about 20 dB under the voice).
- **Sound effects:** see `audio/sfx/SOURCES.txt` (Kenney CC0 + a synthesised whoosh).
- **Mix:** mastered automatically to -14.2 LUFS, true peak -1.3 dBTP.

## Facts checked (2026-12-18)
- **Subagents = topics.** "Beginning in April 2026, agent topics are now called subagents. There are no
  changes to functionality." - Salesforce Help, *Build Enterprise-Ready Agents with the New Agentforce
  Builder* (`ai.agent_builder_intro`) and *Manage Subagents* (`ai.agent_topics_manage`).
- **Agents are built from subagents, instructions and actions** in Agentforce Builder (powered by the
  Atlas Reasoning Engine) - Salesforce Admins blog, *Build With Confidence: Inside the New Agentforce
  Builder* (2026).
- **Actions** are built on invocable/REST Apex, autolaunched flows, prompt templates, external
  services and MuleSoft APIs - Salesforce Help, *Design the Subagents and Actions*
  (`ai.agent_plan_action_design`). The video names only Flows, Apex and prompt templates.
- **Permissions:** a flow-based custom action "adheres to the permissions, field-level security, and
  sharing settings configured in the flow"; the agent user needs access to the objects used -
  Salesforce Help, *Create a Custom Action* (`ai.agent_actions_custom`).
- **Einstein Trust Layer:** zero data retention with third-party LLM providers, plus toxicity and
  prompt-injection detection - Salesforce Help, *Trust and Agentforce* (`ai.copilot_trust`) and
  *Agentforce Security and the Shared Responsibility Model*. **Do not claim data masking:** Salesforce
  states that Trust Layer data masking is disabled for agents.
- **Human handoff:** agents can transfer conversations with an Omni-Channel flow - Salesforce Help,
  Agentforce Builder topic list.
- **Free to try:** Developer Edition orgs include Agentforce and Data Cloud (now Data 360) since
  March 2025 - Salesforce Developers blog, *Introducing the New Salesforce Developer Edition, Now with
  Agentforce and Data Cloud*. Agentforce must be turned on in Setup first.
- The chat in the `demo` scene (order #1042, "Service Agent") is an illustration, not a real org or
  customer.

## Assets used
- `assets/`: none. All visuals are drawn in code (no screenshots, no org data).
- `audio/`: ElevenLabs draft voiceover per scene (`<scene-id>.mp3`, `npm run voice -- 003`), the music
  bed and `sfx/`. Replace each voiceover with your own recording (any of .wav/.mp3/.m4a, same scene id;
  delete the draft .mp3) before publishing.

## Review checklist
- [x] English only, technically accurate (facts above)
- [x] Hook in first 3 seconds
- [x] 30-60 seconds (`npm run validate`: 48.8 s)
- [x] Music and SFX licences recorded (CC0)
- [ ] Voiceover recorded in your own voice (currently ElevenLabs draft, non-commercial)
- [ ] Rendered and watched once on a phone

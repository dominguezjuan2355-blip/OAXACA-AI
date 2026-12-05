# OAXACA AI

**A zero-budget personal AI video studio.**

OAXACA AI is a personal workspace for creating and editing videos without paid APIs, subscriptions, credits, or paid hosting.

## Current status

The studio imports local videos, previews them, trims a selected section, and exports WebM using browser MediaRecorder (where supported). Multiple clips can be reordered and joined into one WebM sequence in real time; audio capture depends on browser support and the tab must remain open during export. A local background audio file can be added and mixed into single-clip and sequence exports where the browser supports audio capture. The v0.6.0 editing panel adds mute-original-audio, horizontal mirror, 90° rotation steps, brightness/contrast/saturation filters, fade-in/fade-out overlays, PNG frame capture, and JSON project-settings save/load. JSON files store edit settings and subtitles only; original video files must be kept and re-imported. A project clip queue supports batch import, individual clip selection, reordering, duplication, removal, and splitting a clip at the playhead into two editable segments. Clips can currently be edited/exported individually; joining the entire sequence into one file is still planned. It also includes a manual subtitle editor with synchronized preview, SubRip (.srt) import, and .srt export. Subtitles can be burned into exported WebM video using browser canvas capture (where supported), and users can add a custom text overlay positioned at the top, center, or bottom. Original audio is carried over when browser capture supports it. The editor also offers volume adjustment, playback speed (0.5×–2×), and selectable original, 16:9, 9:16, or 1:1 output canvas. Alternate aspect ratios use black letterboxing to preserve the full image. Test on the target phone/browser before relying on export. AI features remain planned until implemented and tested.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Zero-cost principles

- No paid API keys, subscriptions, or metered AI services.
- Prefer open-source models and local processing.
- Make resource-heavy features optional.
- Never upload a user's video without an explicit action.
- Be honest about device and free-compute limits.

## Privacy

Video playback, subtitle editing, and SRT parsing happen in the browser. No upload service is included.

See [ROADMAP.md](ROADMAP.md) for planned milestones.

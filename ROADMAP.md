# OAXACA AI — Roadmap

The project must remain usable without paid APIs, subscriptions, credits, or hosting.

## Milestone 1 — Studio foundation
- [x] React + Vite application scaffold
- [x] Responsive dark editor interface
- [x] Import and preview a local video
- [x] No upload endpoint in the starter app
- [x] Basic trim and WebM export with browser MediaRecorder (requires browser support)

## Milestone 2 — Editing
- [ ] Timeline with clip boundaries
- [ ] Trim, split, reorder, and join clips
- [x] Manual subtitle editor with synchronized preview\n- [x] Import and export SubRip (.srt) subtitle files\n- [x] Burn subtitles into exported WebM using canvas capture (browser support required)\n- [x] Add editable text overlays with top/center/bottom placement
- [ ] Basic audio controls
- [ ] Export with selectable resolution and format

## Milestone 3 — AI assistance
- [ ] Speech transcription and subtitle generation with an open model
- [ ] Subtitle translation with an open model
- [ ] Audio cleanup where hardware permits
- [ ] Image enhancement and object tools where hardware permits

## Milestone 4 — Generative media
- [ ] Evaluate open video-generation models and their licenses
- [ ] Optional local inference setup for capable computers
- [ ] Document hardware requirements and model downloads

## Constraints
A Samsung A07 cannot realistically run large, high-quality video-generation models locally. GitHub is for source code, not a free permanent GPU server. The project prioritizes lightweight local features and optional free/open model integrations. No feature will be advertised as working until implemented and tested.

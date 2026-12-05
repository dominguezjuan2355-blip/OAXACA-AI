# OAXACA AI — Roadmap

The project must remain usable without paid APIs, subscriptions, credits, or hosting.

## Milestone 1 — Studio foundation
- [x] React + Vite application scaffold
- [x] Responsive dark editor interface
- [x] Import and preview a local video
- [x] No upload endpoint in the starter app
- [x] Basic trim and WebM export with browser MediaRecorder (requires browser support)

## Milestone 2 — Editing
- [x] Import multiple videos into a project clip queue
- [x] Select and preview clips individually
- [x] Reorder, duplicate, and remove clips
- [x] Split a clip at the playback cursor into two editable segments
- [x] Join clips into one continuous WebM export in browser real time (audio capture depends on browser support)
- [x] Manual subtitle editor with synchronized preview
- [x] Import and export SubRip (.srt) subtitle files
- [x] Burn subtitles into exported WebM using canvas capture (browser support required)
- [x] Add editable text overlays with top/center/bottom placement
- [x] Adjust source audio volume
- [x] Preview and export at selected playback speed
- [x] Export in original, 16:9, 9:16, or 1:1 canvas (letterboxed, no crop)
- [x] Basic audio controls
- [ ] Export with selectable resolution and codec
- [x] Mute original audio in export
- [x] Horizontal mirror and 90° rotation controls
- [x] Brightness, contrast, and saturation filters
- [x] Fade-in and fade-out effects during export
- [x] Save a video frame as PNG
- [x] Save and reload project settings and subtitle metadata as JSON

## Milestone 3 — AI assistance
- [ ] Speech transcription and subtitle generation with an open model
- [ ] Subtitle translation with an open model
- [ ] Audio cleanup where hardware permits
- [x] Add a local background audio track and mix it during WebM export (browser capture support required)
- [ ] Image enhancement and object tools where hardware permits

## Milestone 4 — Generative media
- [ ] Evaluate open video-generation models and their licenses
- [ ] Optional local inference setup for capable computers
- [ ] Document hardware requirements and model downloads

## Constraints
A Samsung A07 cannot realistically run large, high-quality video-generation models locally. GitHub is for source code, not a free permanent GPU server. The project prioritizes lightweight local features and optional free/open model integrations. No feature will be advertised as working until implemented and tested.

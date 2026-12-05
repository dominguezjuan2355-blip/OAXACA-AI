# OAXACA AI

**A zero-budget personal AI video studio.**

OAXACA AI is a personal workspace for creating and editing videos without paid APIs, subscriptions, credits, or paid hosting.

## Current status

The starter studio now imports local videos, previews them, lets you choose start/end points, and exports the selected section as WebM using browser MediaRecorder (where supported). AI features remain planned until implemented and tested.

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

The first editor version is designed to process selected video files in the browser. No upload service is included.

See [ROADMAP.md](ROADMAP.md) for planned milestones.

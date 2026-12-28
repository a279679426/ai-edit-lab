# AI Edit Lab

[简体中文](README.md) · **English**

Combine a rough cut, subtitles and a shot plan in Remotion. Compare framing, caption placement and timing across landscape and portrait layouts.

```mermaid
flowchart LR
  A["Rough cut and SRT"] --> B["Shot plan"] --> C["Composition"] --> D["Preview"] --> E["Export"]
```

## Quick start

Install Node.js, FFmpeg and Chrome. The project includes shot plans. Supply matching media for a complete preview.

```sh
npm ci
npm run studio
```

Compare Demo01 with Demo01Vertical in Studio. For a new edit, fill out `plans/custom.example.json` and use `npm run ingest` with a video containing audio, an SRT file and the shot plan.

## Usage notes

Media checks and rendering fail when files under `public/` are missing. Verify paths and caption timing before exporting a short test range.

## Files and resources

[plans/custom.example.json](plans/custom.example.json) · [scripts/prepare.mjs](scripts/prepare.mjs) · [src/index.jsx](src/index.jsx) · [scripts/render.mjs](scripts/render.mjs) · [Detailed guide (Chinese)](GUIDE.zh-CN.md)

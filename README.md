# AI 剪辑实验室

**简体中文** · [English](README.en.md) · [项目详情](https://a279679426.github.io/ai-edit-lab.html)

## Remotion 怎么让同一套字幕适配横屏和竖屏？

把粗剪、字幕与分镜计划组合成 Remotion 工程。用同一套内容检查横版和竖版的字幕位置、镜头节奏与留白。

```mermaid
flowchart LR
  A["粗剪与字幕"] --> B["分镜计划"] --> C["构图预览"] --> D["短片检查"] --> E["导出"]
```

## 快速开始

准备 Node.js、FFmpeg 和 Chrome。仓库附带分镜配置，预览完整画面还需提供对应媒体。

```sh
npm ci
npm run studio
```

在 Studio 选择 Demo01 和 Demo01Vertical 对比构图。制作新片时，按 `plans/custom.example.json` 填写分镜，使用 `npm run ingest` 导入带音轨的视频、SRT 和分镜文件。

## 使用说明

用 esbuild 打包了 src/index.jsx 和本地依赖，生成 JS 和 CSS。第三方包按外部依赖处理，未渲染成片。

缺少 `public/` 中的媒体时，素材检查和渲染会失败。先检查文件路径与字幕时间，再导出短片段验证。

## 相关文件

[plans/custom.example.json](plans/custom.example.json) · [scripts/prepare.mjs](scripts/prepare.mjs) · [src/index.jsx](src/index.jsx) · [scripts/render.mjs](scripts/render.mjs) · [详细使用说明](GUIDE.zh-CN.md)

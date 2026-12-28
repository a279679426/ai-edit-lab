# AI 剪辑实验室 · 开发与使用说明

[返回项目首页](README.md)

模板使用的音视频素材需自行准备。

## 开下一条

1. 在剪映粗剪，保留需要的停顿。从同一条时间轴导出无压字的 MP4 和校对过的 UTF-8 SRT。需要演示界面时再准备自有录屏或截图。
2. 复制 `plans/custom.example.json` 填分镜。每段填一句标题和一个视觉组件，用 `fromCue` 填该段开始的 SRT 序号（从 1 开始），也可以用 `at` 填秒数。首段从 0 秒开始。第 1、2、3、4 条只用于展示语法，片长由粗剪决定。
3. 导入后在 Studio 预览。先看一个能代表风格的段落，核对字幕、重点和人声，再导出横版或竖版。

当前电脑可双击 `打开模板预览.command`。换机器时安装 Node.js、FFmpeg 和可用的 Chrome，再在此目录执行 `npm ci`。Mac 如遇 npm 证书链错误，可使用 `npm --cafile=/etc/ssl/cert.pem ci`。

```bash
# 导入，当次项目名用小写字母、数字和连字符
npm run ingest -- "/路径/粗剪.mp4" "/路径/字幕.srt" "plans/我的分镜.json" story-03

# 打开工作台，在左侧切换到 Custom 或 CustomVertical
npm run studio -- --props=exports/story-03.props.json

# 只导几秒供检查
npm run render -- Custom exports/story-03-preview.mp4 --props=exports/story-03.props.json --frames=0-149 --scale=0.5

# 导出，横版用 Custom，竖版用 CustomVertical
npm run render -- CustomVertical exports/story-03-竖版.mp4 --props=exports/story-03.props.json
```

`npm run ingest` 会复制或转码所选画面，保留粗剪的人声内容和节奏，并检查字幕重叠、超时和缺少的素材。输入视频要有音轨。成片分辨率跟随所选构图。重做一次可以使用新的项目名，旧项目仍可打开。

### 组件

| `type` | 适用段落 |
| --- | --- |
| `cover` | 开场讲结果。用 `visual.file: "$source"` 和 `visual.mode: "presenter"` 接入粗剪的人物画面。 |
| `compare` | 前后对比，示范版内置示意图。 |
| `flow` | 讲因果或步骤。把每一步的词和说明填进 `items`。 |
| `timeline` | 展示字幕和画面入场。默认按本段字幕依次点亮；每个条目也可用 `atCue` 指定本段内的字幕序号。 |
| `focus` | 讲录屏中的操作。填 `visual.file` 指向截图或录屏、`keyword` 写要看的位置。 |
| `intake` | 罗列交付文件或素材，推荐两张卡。 |
| `recap` | 结尾检查、回顾或预告。 |

素材文件路径相对于分镜 JSON，也支持绝对路径。录屏可用 `visual.offset` 指定从第几秒开始。聚焦区用 `visual.target: [x, y, 宽, 高]`，数值为 0 到 1 的画框比例，前两项是中心点。真人画面可用 `visual.position: "center top"` 调整裁切位置。需要更换系列名或配色时，从 `src/episode.jsx` 的页眉和 `src/style.css` 顶部的颜色变量开始。

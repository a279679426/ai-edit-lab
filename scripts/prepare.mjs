import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync,
  rmSync, writeFileSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {FPS, probe, readJson, root, run, srt, validatePlan, writeJson} from './shared.mjs';

const [input, subtitles, storyboard, slug] = process.argv.slice(2);

function parseSrt(path, frames) {
  const data = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  const stamp = /^(\d{1,3}):(\d{2}):(\d{2})[,.](\d{3})$/;
  const toFrame = (input) => {
    const parts = stamp.exec(input);
    if (!parts) throw new Error('无法解析字幕时间：' + input);
    const [, h, m, s, ms] = parts.map(Number);
    if (m > 59 || s > 59) throw new Error('字幕时间无效：' + input);
    return Math.round((h * 3600 + m * 60 + s + ms / 1000) * FPS);
  };
  if (!data) throw new Error('SRT 内容为空。');
  return data.split(/\n[ \t]*\n+/).map((block, i) => {
    const lines = block.split('\n');
    if (/^\d+$/.test(lines[0].trim())) lines.shift();
    const times = /^\s*(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/.exec(lines.shift() ?? '');
    if (!times) throw new Error(`找不到第 ${i + 1} 条字幕的时间戳。`);
    const from = toFrame(times[1]);
    const end = toFrame(times[2]);
    // A final SRT time may land one frame past a rounded constant-frame-rate video.
    const to = end === frames + 1 ? frames : end;
    const text = lines.join('\n').replace(/<\/?(?:b|i|u|font)\b[^>]*>/gi, '').trim();
    return {from, to, text};
  });
}

function videoFrames(file) {
  const info = probe(file);
  const video = info.streams.find(({codec_type}) => codec_type === 'video');
  const seconds = Number(video?.duration || info.format?.duration);
  if (!video || !Number.isFinite(seconds) || seconds <= 0) throw new Error('无法读取视频时长：' + file);
  return {frames: Math.max(1, Math.round(seconds * FPS)), hasAudio: info.streams.some(
    ({codec_type}) => codec_type === 'audio')};
}

function transcodeVideo(source, target) {
  run('ffmpeg', ['-v', 'error', '-y', '-i', source, '-map', '0:v:0', '-an', '-vf',
    'fps=30,scale=w=min(1920\\,iw):h=min(1920\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', target]);
}

function prepare() {
  if (!input || !subtitles || !storyboard || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(slug ?? '')) {
    throw new Error('用法：npm run ingest -- 粗剪.mp4 字幕.srt 分镜.json 英文项目名');
  }
  const work = join(root, 'public', 'user');
  const assets = join(work, slug);
  const output = join(root, 'exports', slug + '.props.json');
  if (existsSync(assets) || existsSync(output)) throw new Error('项目名已使用，请换一个新名字。');
  const main = resolve(input);
  const planFile = resolve(storyboard);
  const {frames, hasAudio} = videoFrames(main);
  if (!hasAudio) throw new Error('粗剪文件缺少口播音轨。');
  const captions = parseSrt(resolve(subtitles), frames);
  const recipe = readJson(planFile);
  const publicPath = 'user/' + slug + '/';
  mkdirSync(work, {recursive: true});
  mkdirSync(dirname(output), {recursive: true});
  const temp = mkdtempSync(join(work, '.preparing-'));

  try {
    const mediaCache = new Map();
    const scenes = recipe.scenes.map(({fromCue, at, visual, ...scene}, index) => {
      let plannedStart;
      if (typeof at === 'number') {
        plannedStart = Math.round(at * FPS);
      } else if (Number.isInteger(fromCue) && fromCue > 0) {
        plannedStart = captions[fromCue - 1]?.from;
      }
      if (plannedStart === undefined || !Number.isFinite(plannedStart) || plannedStart < 0 ||
          (index === 0 && typeof at === 'number' && at !== 0)) {
        throw new Error(`第 ${index + 1} 个场景需要一个有效的 fromCue 或 at，首个场景从 0 开始。`);
      }
      const from = index ? plannedStart : 0;
      if (!visual) return {...scene, from};

      const isMain = visual.file === '$source';
      if (!visual.file || (isMain && visual.offset !== undefined)) {
        throw new Error('visual 需要 file，$source 会自动按粗剪时间轴对齐。');
      }
      const source = isMain ? main : resolve(dirname(planFile), visual.file);
      const ext = extname(source).toLowerCase();
      const isImage = /^(\.png|\.jpg|\.jpeg|\.webp)$/.test(ext);
      if (!existsSync(source)) throw new Error('素材不存在：' + source);
      if (!mediaCache.has(source)) {
        const mediaName = 'visual-' + (mediaCache.size + 1) + (isImage ? ext : '.mp4');
        const target = join(temp, mediaName);
        let videoLength;
        if (isImage) copyFileSync(source, target);
        else {
          transcodeVideo(source, target);
          videoLength = videoFrames(target).frames;
        }
        mediaCache.set(source, {file: publicPath + mediaName, videoLength});
      }
      const {file, videoLength} = mediaCache.get(source);
      const trim = isMain ? from : Math.round((visual.offset ?? 0) * FPS);
      if (!Number.isInteger(trim) || trim < 0) throw new Error('素材的 offset 必须是非负秒数。');
      if (visual.target && (!Array.isArray(visual.target) || visual.target.length !== 4 ||
          visual.target.some((n) => typeof n !== 'number' || n <= 0 || n >= 1))) {
        throw new Error('聚焦框应传入 0–1 之间的 [x, y, 宽, 高]。');
      }
      return {...scene, from, visual: {...visual, file, trim}, videoLength};
    });
    for (const [i, scene] of scenes.entries()) {
      const end = scenes[i + 1]?.from ?? frames;
      if (scene.videoLength !== undefined && scene.visual.trim + end - scene.from > scene.videoLength) {
        throw new Error(`第 ${i + 1} 段录屏时长不够，请换素材、缩短该场景或调整起点。`);
      }
      delete scene.videoLength;
    }
    const plan = {edition: recipe.edition, name: recipe.name, frames, captions, scenes,
      audio: publicPath + 'voice.m4a'};
    validatePlan(plan);
    run('ffmpeg', ['-v', 'error', '-y', '-i', main, '-map', '0:a:0', '-vn',
      '-af', 'aresample=48000:async=1:first_pts=0,apad', '-t', (frames / FPS).toFixed(6),
      '-c:a', 'aac', '-b:a', '192k', join(temp, 'voice.m4a')]);
    writeFileSync(join(temp, 'aligned.srt'), srt(captions));
    renameSync(temp, assets);
    writeJson(output, {plan});
    console.log(`${frames} 帧，${captions.length} 条字幕，${scenes.length} 个场景\n${output}`);
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
}

try {
  prepare();
} catch (error) {
  console.error(error.stderr?.trim() || error.message);
  process.exitCode = 1;
}

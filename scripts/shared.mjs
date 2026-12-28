import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const FPS = 30;
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const writeJson = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
export const run = (program, args, options = {}) =>
  execFileSync(program, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options});

export const probe = (path) => JSON.parse(run('ffprobe', [
  '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,duration', '-of', 'json', path,
]));

function stamp(frames) {
  const total = Math.round(frames * 1000 / FPS);
  const pad = (number, length = 2) => String(number).padStart(length, '0');
  return [
    pad(Math.floor(total / 3600000)),
    pad(Math.floor(total / 60000) % 60),
    pad(Math.floor(total / 1000) % 60),
  ].join(':') + ',' + pad(total % 1000, 3);
}

export function srt(captions) {
  return captions.map(({from, to, text}, i) => (
    `${i + 1}\n${stamp(from)} --> ${stamp(to)}\n${text}\n`
  )).join('\n');
}

export function validatePlan(plan) {
  const kinds = new Set(['cover', 'compare', 'flow', 'timeline', 'focus', 'intake', 'recap']);
  if (!plan.name || !plan.edition || !plan.audio || !Number.isInteger(plan.frames) || plan.frames < 1 ||
      !Array.isArray(plan.scenes) || !plan.scenes.length || !Array.isArray(plan.captions)) {
    throw new Error('缺少标题、期号、音轨、时长、场景或字幕。');
  }
  if (plan.scenes[0].from !== 0) throw new Error('首个场景须从第 0 帧开始。');
  for (const [index, scene] of plan.scenes.entries()) {
    const end = plan.scenes[index + 1]?.from ?? plan.frames;
    if (!kinds.has(scene.type) || !Number.isInteger(scene.from) || end <= scene.from || end > plan.frames ||
        !Array.isArray(scene.title) || scene.title.length < 1 || scene.title.length > 2 ||
        scene.title.some((line) => typeof line !== 'string' || !line.trim()) ||
        !scene.label || (scene.items && (scene.items.length > 4 ||
          scene.items.some((item) => typeof item.title !== 'string' || typeof item.detail !== 'string')))) {
      throw new Error(`第 ${index + 1} 个场景的类型、标题、标签或时间范围不符合模板。`);
    }
  }
  for (const [index, cue] of plan.captions.entries()) {
    if (!Number.isInteger(cue.from) || !Number.isInteger(cue.to) ||
        cue.from < (plan.captions[index - 1]?.to ?? 0) || cue.to <= cue.from ||
        cue.to > plan.frames || !cue.text?.trim()) {
      throw new Error(`第 ${index + 1} 条字幕为空、重叠或超出素材时长。`);
    }
  }
}

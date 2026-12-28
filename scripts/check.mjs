import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {probe, readJson, root, FPS, validatePlan} from './shared.mjs';

const files = process.argv.slice(2);
if (!files.length) files.push('plans/demo-01.json', 'plans/demo-02.json');
for (const file of files) {
  const document = readJson(file);
  const plan = document.plan ?? document;
  validatePlan(plan);
  const audio = join(root, 'public', plan.audio);
  const {streams, format} = probe(audio);
  if (!streams.some((stream) => stream.codec_type === 'audio') ||
      Math.abs(Number(format.duration) * FPS - plan.frames) > FPS / 5) {
    throw new Error(`${file} 的音频时长与分镜不一致。`);
  }
  for (const {visual} of plan.scenes) {
    if (visual && !existsSync(join(root, 'public', visual.file))) throw new Error('缺少素材 ' + visual.file);
  }
  console.log(`${file} 已通过时长、字幕和素材校验`);
}

import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {FPS, probe, readJson, root, run, srt, validatePlan, writeJson} from './shared.mjs';

const temporary = mkdtempSync(join(tmpdir(), 'ai-edit-voice-'));
const sampleRate = 48000;
const samplesPerFrame = sampleRate / FPS;
const voice = process.env.DEMO_VOICE || 'Tingting';
const speechRate = process.env.DEMO_RATE || '250';

try {
  for (const id of ['01', '02']) {
    const source = readJson(join(root, 'plans', id + '.json'));
    const captions = [];
    const chapters = [];
    const chunks = [];
    let cursor = 0;
    for (const scene of source.scenes) {
      const {lines, ...visual} = scene;
      chapters.push({...visual, from: cursor});
      for (const [index, line] of lines.entries()) {
        const stem = join(temporary, id + '-' + captions.length);
        run('say', ['-v', voice, '-r', speechRate, '-o', stem + '.aiff', line.replace(/\bAI\b/g, 'A I')]);
        const raw = run('ffmpeg', [
          '-v', 'error', '-i', stem + '.aiff',
          '-af', 'silenceremove=start_periods=1:start_duration=0.03:start_threshold=-48dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_duration=0.10:start_threshold=-48dB:start_silence=0.08,areverse',
          '-ar', String(sampleRate), '-ac', '1', '-f', 's16le', '-',
        ], {encoding: null, maxBuffer: 12 * 1024 * 1024});
        const spokenFrames = Math.ceil(raw.length / 2 / samplesPerFrame);
        if (!spokenFrames) throw new Error('合成无声：' + line);
        const padBefore = index === 0 ? 8 : 2;
        const padAfter = index === lines.length - 1 ? (scene === source.scenes.at(-1) ? 19 : 9) : 4;
        captions.push({from: cursor + padBefore, to: cursor + padBefore + spokenFrames + 1, text: line});
        chunks.push(Buffer.alloc(padBefore * samplesPerFrame * 2), raw);
        chunks.push(Buffer.alloc((spokenFrames + padAfter) * samplesPerFrame * 2 - raw.length));
        cursor += padBefore + spokenFrames + padAfter;
      }
    }
    const output = join(root, 'public', 'demo');
    mkdirSync(output, {recursive: true});
    const voiceFile = join(output, id + '.wav');
    run('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(sampleRate), '-ac', '1',
      '-i', '-', '-af', 'highpass=f=70,alimiter=limit=0.90', voiceFile],
    {input: Buffer.concat(chunks), stdio: ['pipe', 'pipe', 'pipe']});
    const plan = {edition: id, name: source.name, audio: 'demo/' + id + '.wav',
      frames: cursor, captions, scenes: chapters};
    validatePlan(plan);
    writeJson(join(root, 'plans', 'demo-' + id + '.json'), plan);
    writeFileSync(join(output, id + '.srt'), srt(captions));
    console.log(`${id}  ${probe(voiceFile).format.duration}s  ${captions.length} 条字幕`);
  }
} finally {
  rmSync(temporary, {recursive: true, force: true});
}

import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {root} from './shared.mjs';

const [mode, ...args] = process.argv.slice(2);
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeOption = process.env.REMOTION_BROWSER || (existsSync(chrome) ? chrome : '');
const options = chromeOption && !args.some((arg) => arg.startsWith('--browser-executable'))
  ? ['--browser-executable=' + chromeOption] : [];
const renderingOptions = mode === 'render' && !args.some((arg) => arg.startsWith('--concurrency'))
  ? ['--concurrency=4'] : [];
const cli = join(root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const result = spawnSync(process.execPath, [cli, mode, 'src/index.jsx', ...args, ...options,
  ...renderingOptions], {stdio: 'inherit', cwd: root});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

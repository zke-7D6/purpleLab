import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn(process.execPath, ['server/index.mjs'], {
  stdio: 'inherit',
  env: process.env,
});

const vite = spawn(npmCmd, ['run', 'dev'], {
  stdio: 'inherit',
  shell: isWin,
  env: process.env,
});

const shutdown = () => {
  server.kill();
  vite.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('exit', (code) => {
  if (code && code !== 0) {
    vite.kill();
    process.exit(code);
  }
});

vite.on('exit', (code) => {
  server.kill();
  process.exit(code ?? 0);
});

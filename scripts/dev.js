const { spawn } = require('child_process');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const procs = [];

function start(executable, args) {
  const p = spawn(executable, args, {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: false,
  });

  p.on('exit', (code) => {
    process.exit(code);
  });

  p.on('error', (err) => {
    console.error(`Failed to start ${executable}:`, err);
    process.exit(1);
  });

  procs.push(p);
}

const node = process.execPath;
const viteScript = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const electronScript = path.join(projectRoot, 'node_modules', 'electron', 'cli.js');

start(node, [viteScript]);
start(node, [electronScript, '.']);

process.on('SIGINT', () => {
  procs.forEach((p) => p.kill('SIGINT'));
  process.exit(0);
});

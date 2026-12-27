// Run all checks from the project root. No downloads or live services are needed.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const checks = [
  ['build.cjs', '--check'],
  ['tests/test.cjs'],
  ['tests/check-crash.cjs'],
  ['tests/traffic.cjs'],
  ['tests/audio-test.cjs'],
  ['tests/assets.cjs'],
];
for (const [name, ...args] of checks) {
  const result = spawnSync(process.execPath, [name, ...args], {
    cwd: path.resolve(__dirname, '..'), stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('All Overdrive checks passed.');

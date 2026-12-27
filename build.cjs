// Build the static browser edition using only Node's standard library.
// Keep the supplied recordings inside the game instead of publishing raw MP3s.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = __dirname;
const read = name => fs.readFileSync(path.join(root, name), 'utf8').replaceAll('\r', '');
const orderedScripts = [
  'engine', 'car', 'road', 'rivals', 'race', 'audio', 'career',
  'panels', 'interior', 'pages', 'game', 'avatar',
].map(name => name + '.js');
const packTag = '<script id="sound-pack" type="application/json">';

function readPack() {
  const page = read('index.html');
  const pack = page.split(packTag)[1]?.split('</script>')[0];
  assert(pack && !pack.includes('<'), 'Missing or unsafe audio data. Restore index.html from Git.');
  const { files } = JSON.parse(pack);
  for (const slot of ['engine', 'drift', 'nitro', 'impact', 'music']) {
    assert(files[slot]?.data?.length > 0, 'Missing audio track ' + slot);
  }
  return pack;
}

function bundle({ silent = false } = {}) {
  const scripts = [];
  let html = read('src/game.html');
  html = html.replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g, (_, name) =>
    '<style>\n' + read('src/' + name) + '\n</style>'
  );
  html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_, name) => {
    const code = read('src/' + name);
    new vm.Script(code, { filename: name });
    assert(!/<\/script\b/i.test(code), 'Escape the closing script tag in ' + name);
    scripts.push(name);
    return '<script>\n' + code + '\n</script>';
  });
  assert.deepEqual(scripts, orderedScripts, 'Check script order in src/game.html');
  assert(!html.includes('/api/') && !/\bfetch\s*\(/.test(html), 'The Pages edition stays local');
  const empty = packTag + '{"files":{}}';
  assert(html.includes(empty));
  return silent ? html : html.replace(empty, () => packTag + readPack());
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const page = bundle();
  if (check) {
    assert(page === read('index.html'), 'Published page is stale. Run npm run build and commit index.html.');
    console.log('PASS · index.html matches the source and embedded sound pack');
  } else {
    const output = path.join(root, 'index.html');
    fs.writeFileSync(output + '.tmp', page);
    fs.renameSync(output + '.tmp', output);
    console.log('Built index.html with the five bundled sounds');
  }
}
module.exports = { bundle, read, orderedScripts };


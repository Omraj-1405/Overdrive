const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { read } = require('../build.cjs');

const html = read('index.html');
const { files } = JSON.parse(html.split('<script id="sound-pack" type="application/json">')[1].split('</script>')[0]);
const hashes = {
  engine: '872e4588c8002778d5b7bada01685c7b050b610ff369647e9ab1d7e640188c14',
  drift: '5bc01d40dce24a5acbd78132d21726e942377d292447d0a3400abb5d4fd5418a',
  nitro: '411910c02118db3313b0269d73df77ab7d538a22439dd711f004a95596b5d653',
  impact: 'edb6214c7f56c10fafb79148ad63ab82af82c7a5a307f4831ce7f69126c908a9',
  music: '3d6f7ab250d17a63aabf73d023adfe694ffb738b4f89c6f90ced4290b4e40f0b',
};
assert.deepEqual(Object.keys(files).sort(), Object.keys(hashes).sort());
for (const [key, hash] of Object.entries(hashes)) {
  const { data, cue } = files[key];
  const bytes = Buffer.from(data, 'base64');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, key);
  assert(cue.from >= 0);
  if (key === 'impact') assert.equal(cue.loop, undefined);
  else assert(cue.from < cue.loop && cue.loop + cue.blend < cue.end && cue.blend > 0);
}
assert(!/<script[^>]+src=|<link[^>]+rel="stylesheet"|\/api\/|libfile_|[A-Z]:\\Users\\/i.test(html));
assert(html.includes('https://overdrive-horizon-live-26.newcrust512.chatgpt.site/'));
console.log('PASS · five audio fingerprints, loop boundaries and standalone build');

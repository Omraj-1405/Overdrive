// Tests playback decisions and offline export. No physical audio device or recordings are used.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { bundle, read } = require('../build.cjs');
const marker = '<script id="sound-pack" type="application/json">';
const noop = () => {};
const flush = () => new Promise((ok) => setImmediate(ok));

function boot(page) {
  const events = {},
    voices = [],
    gains = [];
  let saved;
  const pack = page.split(marker)[1].split('</script>')[0];
  const host = { textContent: pack, outerHTML: marker + '</script>' };
  function el(tag) {
    return {
      tag,
      children: [],
      classList: { toggle: noop },
      setAttribute: noop,
      click: noop,
      remove: noop,
      append(...nodes) {
        this.children.push(...nodes);
      },
    };
  }
  const document = {
    getElementById: (id) => (id === 'sound-pack' ? host : null),
    createElement: el,
    documentElement: { outerHTML: page.replace(marker + pack, marker) },
    querySelector: () => null,
    addEventListener: (k, f) => {
      events[k] = f;
    },
    body: el('body'),
  };
  function param() {
    return {
      value: 1,
      cancelScheduledValues: noop,
      setTargetAtTime(v) {
        this.value = v;
      },
    };
  }
  class MockContext {
    currentTime = 1;
    state = 'running';
    decodeAudioData(bytes) {
      assert.ok(bytes.byteLength);
      return Promise.resolve({ duration: 1, length: 1 });
    }
    createGain() {
      const node = { connect: noop, disconnect: noop, gain: param() };
      gains.push(node);
      return node;
    }
    createBufferSource() {
      const node = {
        connect: noop,
        disconnect: noop,
        playbackRate: param(),
        start() {
          this.started = true;
        },
        stop() {
          this.stopped = true;
        },
      };
      voices.push(node);
      return node;
    }
  }
  const sandbox = {
    window: { AudioContext: MockContext },
    document,
    Blob,
    btoa,
    atob,
    setTimeout: noop,
    URL: {
      createObjectURL(blob) {
        saved = blob;
        return 'blob:test';
      },
      revokeObjectURL: noop,
    },
  };
  const api = vm.runInNewContext(read('src/audio.js') + '\nraceAudio;', sandbox);
  api.capture();
  return { api, voices, gains, events, content: el('div'), getExport: () => saved.text() };
}

async function check() {
  const game = boot(bundle({ silent: true }));
  const { api, content, gains, voices } = game;
  api.panel(content);
  const mixer = content.children[0];
  const rows = mixer.children.filter((child) => child.className === 'mix-row');
  assert.equal(rows.length, 5);
  const button = mixer.children.find((child) => child.textContent === 'Save game with sound');
  for (const [i, row] of rows.entries()) {
    const field = row.children.find((child) => child.type === 'file');
    const markerText = 'test-slot-' + i;
    // This is deliberately only a label. The mocked decoder does not produce PCM.
    field.files = [new Blob([markerText])];
    field.files[0].name = 'Take </script> ' + i + '.wav';
    field.onchange();
    await flush();
  }
  assert.equal(button.disabled, false);
  rows[0].children[2].onclick();
  assert.equal(voices[0].started, true);
  assert.equal(voices[0].loop, false);
  api.stopPreview();
  assert.equal(voices[0].stopped, true);
  button.onclick();
  const saved = await game.getExport();
  const pack = JSON.parse(saved.split(marker)[1].split('</script>')[0]);
  assert.equal(Object.keys(pack.files).length, 5);
  assert.equal(atob(pack.files.engine.data), 'test-slot-0');
  assert.equal(pack.files.engine.name, 'Take </script> 0.wav');
  assert.equal(saved.includes('Take </script>'), false);
  api.closePanel();
  const car = { v: 0, drift: false, using: false };
  api.onState('count');
  api.update('count', car, false, false);
  const idle = voices[1].playbackRate.value;
  assert.equal(voices[1].loop, true);
  api.onState('race');
  car.v = 76;
  car.drift = car.using = true;
  api.update('race', car, true, false);
  assert(voices[1].playbackRate.value > idle);
  assert.equal(voices.filter((v) => v.loop).length, 4);
  api.impact();
  api.impact();
  assert.equal(voices.length, 6);
  assert.equal(voices[5].loop, false);
  car.drift = car.using = false;
  api.update('race', car, true, false);
  assert.equal(voices.filter((v) => v.loop && !v.stopped).length, 2);
  api.mute();
  assert.equal(gains[0].gain.value, 0);
  api.mute();
  assert(gains[0].gain.value > 0);
  api.onState('paused');
  assert(voices.every((v) => v.stopped));
  const restored = boot(saved);
  restored.events.pointerdown();
  await flush();
  restored.api.onState('race');
  restored.api.update('race', car, true, false);
  assert.equal(restored.voices.length, 2);
  restored.api.onState('finish');
  assert(restored.voices.every((v) => v.stopped));
  console.log('PASS: local import, preview, export, reload, engine speed, effects, mute and pause.');
}

check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

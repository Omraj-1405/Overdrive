// Node-only smoke tests for the game. Run with node tests/test.cjs.
// The canvas and WebGL objects below are stand-ins. They check values sent
// to the GPU but cannot check image quality, shader compilation or frame rate.
'use strict';
const { bundle, read, orderedScripts } = require('../build.cjs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const log = console.log;
const html = bundle({ silent: true });
const sources = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), (m) => m[1]);
assert.equal(sources.length, orderedScripts.length);
// Avatar DOM events are exercised in-browser. Only load game code into the mock DOM.
sources.pop();
const markup=html.replace(/<script>[\s\S]*?<\/script>/g,'');
const ids = Array.from(markup.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
assert.equal(ids.length, new Set(ids).size, 'Duplicate ID in index.html');
for (const match of sources.join('\n').matchAll(/\$\('([^']+)'\)/g))
  assert.ok(ids.includes(match[1]), 'Missing ID ' + match[1]);

function createGame(extra={}){
const stub = () => {},
  cls = { add: stub, remove: stub, toggle: stub },
  nodes = {},
  listeners = {},
  db = {};
const fake = new Proxy(
  {
    measureText: () => ({ width: 672 }),
    createLinearGradient: () => ({ addColorStop: stub }),
    createRadialGradient: () => ({ addColorStop: stub }),
    getProgramParameter: (p, k) => (k === 680 ? 0 : true),
    ACTIVE_UNIFORMS: 680,
    getShaderParameter: () => true,
    bufferData: (tag, data) => {
      for (let i = 0; i < data.length; i++)
        if (!Number.isFinite(data[i])) throw Error('Invalid vertex ' + i);
    },
  },
  { get: (o, k) => (k in o ? o[k] : stub) }
);
function element() {
  return {
    set innerHTML(html) {
      this.children = [];
      this.markup = html;
    },
    get innerHTML() {
      return this.markup || '';
    },
    style: { setProperty: stub },
    setAttribute: stub,
    events: {},
    setPointerCapture: stub,
    addEventListener(type, fn) {
      (this.events[type] ??= []).push(fn);
    },
    classList: cls,
    dataset: {},
    children: [],
    append(...c) {
      for(const child of c)if(typeof child==='object')child.parentNode=this;
      this.children.push(...c);
    },
    insertBefore(child,before){
      this.children=this.children.filter(item=>item!==child);
      this.children.splice(this.children.indexOf(before),0,child);
    },
    firstElementChild: {},
    getContext: () => fake,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
}
for (let id of ids) nodes[id] = element();
const env = {
  assert,
  log,
  matchMedia: () => ({ matches: false }),
  localStorage: { getItem: (k) => db[k], setItem: (k, v) => (db[k] = v) },
  performance,
  navigator: {},
  requestAnimationFrame: stub,
  HTMLElement: class {},
  innerWidth: 1366,
  innerHeight: 768,
  devicePixelRatio: 1,
  document: {
    getElementById: (id) => nodes[id],
    createElement: element,
    body: element(),
    addEventListener: stub,
    querySelectorAll: () => [],
  },
  window: { addEventListener: (k, f) => (listeners[k] = f) },
};
Object.assign(env,extra);
vm.createContext(env);

sources.forEach((script, i) => vm.runInContext(script, env, { filename: orderedScripts[i] }));
return env;
}
if(require.main===module)vm.runInContext(read('tests/drive-test.js'), createGame(), { filename: 'drive-test.js', timeout: 165000 });
else module.exports=createGame;

const vm=require('node:vm'),assert=require('node:assert/strict');
const {read}=require('../build.cjs');
const game=require('./test.cjs');
const env=game({location:{protocol:'https:'},fetch(){throw Error('Unexpected network call')}});
vm.runInContext(read('tests/crash-tests.js'),env,{filename:'crash-tests.js',timeout:165000});
vm.runInContext("goHome(); $('duel').onclick(); assert.equal(dialog,'online'); assert.equal(live.connected,false); back();",env);
console.log('PASS Pages menu and offline play.');

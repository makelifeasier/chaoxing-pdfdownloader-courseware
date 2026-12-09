import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate as tick} from 'node:timers/promises';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';

const source = readFileSync(new URL('../extension/updates.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../extension/manager.html', import.meta.url), 'utf8');
const cacheKey = 'courseware:update-check';
async function setup({reply='1.0.10', installed='1.0.10', cached} = {}) {
  const dom = new JSDOM(html, {url:'https://extension.test/manager.html'});
  const {document, localStorage} = dom.window;
  if (cached !== undefined) localStorage.setItem(cacheKey, JSON.stringify(cached));
  const calls = [];
  let value = reply;
  const fetch = async (url, options) => {
    calls.push({url,options});
    if (value instanceof Error) throw value;
    if (value === null) return {ok:false};
    return {ok:true, json:async()=>({version:value})};
  };
  vm.runInNewContext(source, {chrome:{runtime:{getManifest:()=>({version:installed})}}, document, localStorage, fetch, AbortSignal});
  const get = id => document.getElementById(id);
  await tick();
  return {calls,localStorage, get, set:valueNext=>{value=valueNext;}, manual:async()=>{get('check-update').click();await tick();},
    status:()=>get('update-status').textContent, hidden:()=>get('update-link').hidden};
}

test('manual UI checks only the public source manifest without credentials; a higher source version is not a released installer', async()=>{
  const h = await setup({reply:'1.0.11'});
  assert.equal(h.calls.length,1); assert.match(h.calls[0].url,/\/main\/extension\/manifest\.json$/);
  const opts=h.calls[0].options;
  assert.deepEqual([opts.credentials,opts.redirect,opts.referrerPolicy,opts.cache],['omit','error','no-referrer','no-store']);
  assert.equal(h.get('extension-version').textContent,'v1.0.10');
  assert.match(h.status(),/主分支版本更高：v1\.0\.11/); assert.match(h.status(),/不代表/); assert.equal(h.hidden(),false);
});

test('numeric comparison supports newer/equal/older, length padding and bounded version components',async()=>{
  for(const [remote,installed,higher] of [['1.0.10','1.0.9',true],['1.0.9','1.0.10',false],['1','1.0',false],['1.2.0.1','1.2',true],['65535','65535.0',false]]){
    const h=await setup({reply:remote,installed}); await h.manual();
    assert.equal(h.hidden(),!higher); assert.match(h.status(),higher?/版本更高/:/不低于/);
  }
});

test('fresh valid cache is used; clicking always forces a new check',async()=>{
  const h=await setup({cached:{version:'2.0',checkedAt:Date.now()-1000}});
  assert.equal(h.calls.length,0);assert.equal(h.hidden(),false);await h.manual();
  assert.equal(h.calls.length,1);assert.equal(h.hidden(),true);
});

test('expired, future, malformed and version-invalid caches are not trusted',async()=>{
  for(const cached of [{version:'3',checkedAt:Date.now()-86400001},{version:'3',checkedAt:Date.now()+600000},{version:'2',checkedAt:'10'},{version:'Infinity',checkedAt:Date.now()}]){
    const h=await setup({cached}); assert.equal(h.calls.length,1); assert.equal(h.hidden(),true);
  }
});

test('failed forced check invalidates stale positive cache and UI; failures do not install anything',async()=>{
  for(const bad of [new Error('offline'),null,12,'0','2.09','65536','1.2.3.4.5','2-beta']){
    const h=await setup({reply:'3.0'});assert.equal(h.hidden(),false);h.set(bad);await h.manual();
    assert.equal(h.hidden(),true);assert.match(h.status(),/无法确认/);assert.equal(h.localStorage.getItem(cacheKey),null);
    assert.equal(h.get('check-update').disabled,false);
  }
});

const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../dist');
const source = fs.readFileSync(path.join(root,'sw.js'),'utf8');
assert.match(source,/retaliation-shell-[0-9a-f]{16}/,'the build stamps a cache version');
// The page must be complete by itself: nothing else is guaranteed to be offline.
const page = fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/<script type="module">[\s\S]*?<\/script>/,'');
assert(!/<script|rel="stylesheet"|assets\//.test(page),'scripts and styles are inside index.html');
async function run() {
 const handlers={}, stores=new Map(); let offline=false, auth=false, optionalFailure=false, skipped=false, claimed=false;
 const origin='https://example.test/';
 const cacheApi={
  async open(name){if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {async put(url,response){store.set(url,response.clone())},async match(url){return store.get(url)?.clone()}}},
  async keys(){return [...stores.keys()]},async delete(name){return stores.delete(name)}
 };
 const context={URL,Promise,Error,Response,Headers,caches:cacheApi,fetch:async url=>{
  if(offline)throw Error('Offline');
  const file=new URL(typeof url==='string'?url:url.url).pathname.slice(1)||'index.html';
  if(optionalFailure && file!=='index.html') throw Error('Optional file missing');
  if(auth && file==='index.html')return new Response('<html>Sign in</html>');
  return new Response(fs.readFileSync(path.join(root,file)),{status:200});
 },self:{registration:{scope:origin},location:{origin:new URL(origin).origin},clients:{async claim(){claimed=true},async matchAll(){return [{postMessage(data){assert.equal(data.type,'OFFLINE_INSTALL_FAILED')}}]}},skipWaiting(){skipped=true},addEventListener(type,fn){handlers[type]=fn}}};
 vm.runInNewContext(source,context);
 const lifecycle=async type=>{let pending;handlers[type]({waitUntil(p){pending=p}});await pending};
 await lifecycle('install'); assert.equal(skipped,false,'updates must not force activation');
 stores.set('retaliation-shell-old',new Map());stores.set('unrelated-cache',new Map());
 await lifecycle('activate'); assert(claimed);assert(!stores.has('retaliation-shell-old'));assert(stores.has('unrelated-cache'));
 offline=true;
 for(const target of ['', 'index.html','icons/icon-192.png','manifest.webmanifest']){
  let response;handlers.fetch({request:{url:origin+target,method:'GET',mode:target===''||target==='index.html'?'navigate':'cors'},respondWith(p){response=p}});
  const result=await response;assert(result.ok);assert((await result.arrayBuffer()).byteLength>0);
 }
 let intercepted=false;handlers.fetch({request:{url:origin+'auth/login',method:'GET',mode:'navigate'},respondWith(){intercepted=true}});assert(!intercepted,'auth routes must not be cached');
 handlers.message({data:{type:'APPLY_UPDATE'}});assert(skipped);
 offline=false;optionalFailure=true;await lifecycle('install');optionalFailure=false;auth=true;await assert.rejects(lifecycle('install'),/Not the app shell/);
 console.log('Passed: offline shell and assets, explicit update activation, cache cleanup isolation, authentication page rejection, optional file failures do not block installation.');
}
run().catch(e=>{console.error(e);process.exitCode=1});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldUseLargeSave, saveLargeGitHubChange, MAX_FILE_BYTES } from './github-large-save.mjs';
const HEAD='a'.repeat(40), NEXT='b'.repeat(40);
function mock({stale=false, lateConflict=false, failVideo=false}={}) {
  const calls=[]; let reads=0;
  const fetchImpl=async(url,{method,headers,body})=>{
    assert.equal(headers.Authorization,'Bearer test-token');
    const path=new URL(url).pathname.split('/git/')[1];
    const payload=body?JSON.parse(body):null;
    calls.push({path,method,payload:path==='blobs'?{size:payload.content.length}:payload});
    if(path.startsWith('ref/heads/')) return Response.json({object:{sha:stale||(++reads>1&&lateConflict)?NEXT:HEAD}});
    if(path===`commits/${HEAD}`) return Response.json({tree:{sha:'tree0'}});
    if(path==='blobs') return failVideo?Response.json({message:'Test upload failed'},{status:413}):Response.json({sha:'blob'+calls.length});
    if(path==='trees') return Response.json({sha:'tree1'});
    if(path==='commits') return Response.json({sha:NEXT});
    if(path.startsWith('refs/heads/')) return Response.json({object:{sha:NEXT}});
    throw new Error('Unexpected request '+path);
  };
  return {calls,fetchImpl};
}
const args=(mock, additions, deletions=[])=>({owner:'baldirialba',name:'portfolioweb',branch:'preview/test',expectedHead:HEAD,additions,deletions,token:'test-token',message:'Update test',encode:b=>Buffer.from(b).toString('base64'),fetchImpl:mock.fetchImpl});
test('route video saves and large groups, keep small text saves standard',()=>{
  assert.equal(shouldUseLargeSave([{path:'index.yaml',contents:new Uint8Array(100)}]),false);
  assert.equal(shouldUseLargeSave([{path:'video.MP4',contents:new Uint8Array(100)}]),true);
  assert.equal(shouldUseLargeSave([{path:'a.jpg',contents:new Uint8Array(5*1024*1024)},{path:'b.png',contents:new Uint8Array(5*1024*1024)}]),true);
});
test('large MP4 and data uploaded separately, single atomic commit, original content preserved',async()=>{
  const m=mock(); const video=new Uint8Array(32*1024*1024); video[0]=42;
  const yaml=new TextEncoder().encode('title: Test\n');
  const result=await saveLargeGitHubChange(args(m,[{path:'public/test.mp4',contents:video},{path:'src/content/test/index.yaml',contents:yaml}],[{path:'public/old.jpg'}]));
  assert.equal(result,NEXT);
  assert.equal(m.calls.filter(x=>x.path==='blobs').length,2);
  assert.equal(m.calls.find(x=>x.path==='blobs').payload.size,Math.ceil(video.length/3)*4);
  const tree=m.calls.find(x=>x.path==='trees').payload;
  assert.equal(tree.base_tree,'tree0');
  assert.deepEqual(tree.tree.map(x=>x.path),['public/test.mp4','src/content/test/index.yaml','public/old.jpg']);
  assert.equal(tree.tree.at(-1).sha,null);
  const commit=m.calls.find(x=>x.path==='commits').payload;
  assert.deepEqual(commit.parents,[HEAD]);
  assert.equal(m.calls.at(-1).payload.force,false);
});
test('stale head is refused before upload',async()=>{const m=mock({stale:true});await assert.rejects(saveLargeGitHubChange(args(m,[{path:'test.mp4',contents:new Uint8Array(2)}])),/cambiado/);assert.equal(m.calls.length,1);});
test('concurrent save is never overwritten',async()=>{const m=mock({lateConflict:true});await assert.rejects(saveLargeGitHubChange(args(m,[{path:'test.mp4',contents:new Uint8Array(2)}])),/cambiado/);assert.equal(m.calls.some(x=>x.method==='PATCH'),false);});
test('failed file upload never publishes project',async()=>{const m=mock({failVideo:true});await assert.rejects(saveLargeGitHubChange(args(m,[{path:'test.mp4',contents:new Uint8Array(2)}])),/HTTP 413/);assert.equal(m.calls.some(x=>x.method==='PATCH'),false);});
test('oversize file gets clear error before network request',async()=>{const m=mock();await assert.rejects(saveLargeGitHubChange(args(m,[{path:'test.mp4',contents:{byteLength:MAX_FILE_BYTES+1}}])),/100 MiB/);assert.equal(m.calls.length,0);});

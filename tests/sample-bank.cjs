// Run: node tests/sample-bank.cjs
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..');
const sandbox={window:{},Map,AbortController,setTimeout,clearTimeout,fetch:async url=>({ok:!url.includes('missing'),arrayBuffer:async()=>new ArrayBuffer(16)})};
vm.runInNewContext(fs.readFileSync(path.join(base,'samples/manifest.js'),'utf8')+'\n'+fs.readFileSync(path.join(base,'sample-bank.js'),'utf8'),sandbox);
const manifest=sandbox.window.GuitarSampleManifest,bank=sandbox.window.GuitarSamples;
assert.equal(Object.values(manifest).flat().length,180);
for(const e of Object.values(manifest).flat()){
  const b=fs.readFileSync(path.join(base,'samples',e.p));
  assert.ok(b.length>1000);
  assert.equal(b.toString('ascii',0,4),e.p.endsWith('.ogg')?'OggS':'RIFF');
}
const open=[40,45,50,55,59,64];
for(const tone of ['acoustic','nylon'])for(let s=0;s<6;s++)for(let fret=0;fret<=18;fret++){
  const m=open[s]+fret,a=bank.pick(tone,s,m,'normal'),b=bank.pick(tone,s,m,'accent');
  assert.equal(a.s,s);assert.equal(b.s,s);assert.ok(Math.abs(a.m-m)<=1);
  assert.equal(a.l,0);assert.equal(b.l,1);
}
for(let m=40;m<=85;m++)assert.ok(Math.abs(bank.pick('clean',0,m).m-m)<=3);
assert.equal(bank.family('drive'),'electric');
assert.equal(bank.pick('nylon',0,40,'strum').l,1);
const fakeAudio={
  decodeAudioData:async()=>({numberOfChannels:1,sampleRate:1000,length:6000,getChannelData:()=>Float32Array.from({length:6000},(_,i)=>.05*Math.sin(i))}),
  createBuffer(chans,len,rate){const x=new Float32Array(len);return {numberOfChannels:chans,length:len,sampleRate:rate,duration:len/rate,getChannelData:()=>x};}
};
(async()=>{
  const request={tone:'acoustic',s:0,m:41,art:'normal'},map=await bank.prepare(fakeAudio,[request,request]);
  assert.equal(map.requested,1);assert.equal(map.size,1);
  const sample=bank.sample('acoustic',0,41,'normal',map);
  assert.ok(sample);assert.ok(Math.abs(sample.rate-2**(1/12))<1e-9);
  assert.equal(sample.buffer.length,4000);
  assert.ok(bank.sample('acoustic',0,41,'normal'));
  assert.equal(bank.sample('acoustic',1,45,'normal',map),null);
  console.log('PASS: 180 real audio files; note/string/layer mapping, pitch shifts, decode cache and fallback');
})().catch(e=>{console.error(e);process.exitCode=1;});

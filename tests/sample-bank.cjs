// Run: node tests/sample-bank.cjs
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..');
const sandbox={window:{},Map,AbortController,setTimeout,clearTimeout,fetch:async url=>({ok:!url.includes('missing'),arrayBuffer:async()=>new ArrayBuffer(16)})};
vm.runInNewContext(fs.readFileSync(path.join(base,'samples/manifest.js'),'utf8')+'\n'+fs.readFileSync(path.join(base,'sample-bank.js'),'utf8'),sandbox);
const manifest=sandbox.window.GuitarSampleManifest,bank=sandbox.window.GuitarSamples;
assert.equal(Object.values(manifest).flat().length,264);
assert.equal(manifest.nylon.filter(x=>x.l===2).length,42);
assert.equal(manifest.steel.filter(x=>x.l===2).length,42);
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
assert.equal(bank.pick('nylon',0,40,'soft-strum').l,2);
assert.equal(bank.pick('acoustic',0,40,'soft-strum').l,2);
assert.equal(bank.pick('clean',0,40,'soft-strum').p,bank.pick('clean',0,40,'strum').p);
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
  const selected=await bank.prepare(fakeAudio,[{tone:'nylon',s:0,m:40,art:'strum'},{tone:'nylon',s:0,m:40,art:'soft-strum'}]);
  assert.equal(selected.size,2);
  const firm=bank.sample('nylon',0,40,'strum',selected),light=bank.sample('nylon',0,40,'soft-strum',selected);
  assert.notEqual(firm.buffer,light.buffer);assert.equal(firm.rate,light.rate);
  const fallback=new Map([[bank.pick('nylon',0,40,'strum').p,firm.buffer]]);
  assert.equal(bank.sample('nylon',0,40,'soft-strum',fallback).buffer,firm.buffer);
  const alt=await bank.prepare(fakeAudio,['normal','alternate'].map(art=>({tone:'hall',s:3,m:64,art})));
  assert.equal(alt.size,2);
  const a=bank.sample('hall',3,64,'normal',alt),b=bank.sample('hall',3,64,'alternate',alt);
  assert.notEqual(a.buffer,b.buffer);
  assert.ok(Math.abs(b.root+12*Math.log2(b.rate)-64)<1e-8);
  const steel=await bank.prepare(fakeAudio,[{tone:'acoustic',s:0,m:40,art:'strum'},{tone:'acoustic',s:0,m:40,art:'soft-strum'}]);
  assert.equal(steel.size,2);
  assert.notEqual(bank.sample('acoustic',0,40,'strum',steel).buffer,bank.sample('acoustic',0,40,'soft-strum',steel).buffer);
  const mock={
    decodeAudioData:async()=>({sampleRate:44100,getChannelData:()=>new Float32Array(3000000)}),
    createBuffer:(_,length)=>({length,getChannelData:()=>new Float32Array(length)})
  };
  for(const style of ['finger','pick']){
    const hits=await bank.rhythm(mock,true,style);
    assert.equal(hits[style].length,12);
    assert.equal(hits.s.length,8);
    assert.equal(hits.h.length,8);
    assert.equal(Object.values(hits).flat().length,54);
    for(const k of ['kit',style]){
      const audio=fs.readFileSync(path.join(base,'samples','rhythm',k+'.flac'));
      assert.equal(audio.toString('ascii',0,4),'fLaC');
      const frames=Number(audio.readBigUInt64BE(18)&0xfffffffffn);
      const cuts=k==='kit'?Object.entries(hits).filter(([key])=>key!==style).flatMap(([,a])=>a):hits[k];
      assert.equal(cuts.reduce((sum,b)=>sum+b.length+512,0),frames);
    }
  }
  console.log('PASS: 42 acoustic drum hits and two 12-note bass banks');
  console.log('PASS: 264 real audio files; note/string/layer mapping, pitch shifts, light nylon and steel layers and fallback');
})().catch(e=>{console.error(e);process.exitCode=1;});

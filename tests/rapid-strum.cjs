// Run: node tests/rapid-strum.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const definitions=html.match(/const CHORDS = \{[\s\S]*?\n\};/)[0];
const source=fs.readFileSync(path.join(base,'studio.js'),'utf8').replace('window.GuitarStudio={','window.__test={guitarNotes,chord,engine,newProject,sanitize};window.GuitarStudio={');
let requests=[];
const window={addEventListener(){},GuitarSamples:{sample(tone,s,m,art){requests.push({tone,s,m,art});return {buffer:{duration:4},rate:1};}}};
const math=Object.create(Math);math.random=()=>.5;
const sandbox={Math:math,window,document:{getElementById(){return {addEventListener(){}}}},localStorage:{getItem(){return null}},setTimeout,clearTimeout};
vm.runInNewContext(definitions+'\n'+source,sandbox);
const {guitarNotes,chord,engine,newProject,sanitize}=window.__test;
const c=chord(4,'maj');
assert.equal(guitarNotes(c,'D').length,6);
assert.equal(guitarNotes(c,'U').length,6);
assert.equal(newProject().softRepeat,false);
assert.equal(sanitize({...newProject(),softRepeat:true}).softRepeat,true);
assert.equal(sanitize({...newProject(),softRepeat:undefined}).softRepeat,false);
function audioParam(){return {value:0,events:[],setValueAtTime(v,t){this.events.push(['set',v,t]);},linearRampToValueAtTime(v,t){this.events.push(['linear',v,t]);},exponentialRampToValueAtTime(v,t){this.events.push(['exp',v,t]);},cancelScheduledValues(t){this.events.push(['cancel',0,t]);},setTargetAtTime(v,t,k){this.events.push(['target',v,t,k]);}};}
function node(){return {connect(){},disconnect(){}};}
function run(bpm,softRepeat,tone='acoustic',liveFeel=false){
  requests=[];const sources=[],gains=[],filters=[];
  const ac={destination:node(),currentTime:0,createGain(){const n={...node(),gain:audioParam()};gains.push(n);return n;},
    createDynamicsCompressor(){return {...node(),threshold:audioParam(),ratio:audioParam()};},
    createBiquadFilter(){const n={...node(),frequency:audioParam(),Q:audioParam()};filters.push(n);return n;},
    createWaveShaper(){return node();},
    createBufferSource(){const n={...node(),playbackRate:audioParam(),detune:audioParam(),start(t){this.started=t;},stop(t){this.ended=t;}};sources.push(n);return n;}};
  const p=newProject();p.tone=tone;p.bpm=bpm;p.enabled.drums=false;p.enabled.bass=false;p.softRepeat=softRepeat;p.liveFeel=liveFeel;
  const e=engine(ac,p),dt=60/bpm/4;
  e.guitar(c,'D',1);e.guitar(c,'D',1+dt);e.guitar(c,'u',1+2*dt);e.guitar(c,'D',3);
  const noteGains=gains.filter(g=>g.gain.events.some(x=>x[0]==='linear'));
  return {requests:[...requests],starts:sources.map(s=>s.started),notes:noteGains.map(n=>n.gain.events),filters:filters.map(f=>f.frequency.events)};
}
for(const bpm of [60,90,120,180,250]){
  const old=run(bpm,false),soft=run(bpm,true),legacy=run(bpm,undefined);
  assert.deepEqual(old,legacy);
  assert.deepEqual(old.requests,soft.requests);
  assert.deepEqual(old.starts,soft.starts);
  assert.equal(soft.notes.length,24);
  const attack=n=>n.find(x=>x[0]==='linear');
  for(let i=0;i<24;i++){
    const a=attack(old.notes[i]),b=attack(soft.notes[i]);
    if(i>=6&&i<12){
      assert.ok(b[1]<a[1]);
      assert.ok(b[2]>a[2]);
    }else assert.deepEqual(a,b);
  }
  const originalNylon=run(bpm,true,'nylon',false),liveNylon=run(bpm,true,'nylon',true);
  assert.equal(liveNylon.requests.length,originalNylon.requests.length);
  assert.deepEqual(liveNylon.requests.map(x=>[x.s,x.m]),originalNylon.requests.map(x=>[x.s,x.m]));
  assert.ok(liveNylon.requests.slice(6,12).every(x=>x.art==='soft-strum'));
  assert.deepEqual(liveNylon.requests.slice(0,6),originalNylon.requests.slice(0,6));
  assert.deepEqual(liveNylon.requests.slice(12),originalNylon.requests.slice(12));
  assert.equal(liveNylon.starts[6],originalNylon.starts[6]);
  assert.ok(Math.abs(liveNylon.starts[11]-originalNylon.starts[11])<1e-9);
  for(let i=0;i<24;i++)assert.ok(Math.abs(liveNylon.starts[i]-originalNylon.starts[i])<.003);
  for(const tone of ['acoustic','clean','bright','chorus','crunch','drive','muted']){
    const original=run(bpm,true,tone,false),live=run(bpm,true,tone,true);
    assert.deepEqual(live.requests.map(x=>[x.s,x.m]),original.requests.map(x=>[x.s,x.m]));
    assert.ok(live.requests.slice(6,12).every(x=>x.art==='soft-strum'));
    assert.deepEqual(live.requests.slice(0,6),original.requests.slice(0,6));
    assert.deepEqual(live.requests.slice(12),original.requests.slice(12));
    assert.equal(live.starts.length,original.starts.length);
    for(let i=0;i<live.starts.length;i++)assert.ok(Math.abs(live.starts[i]-original.starts[i])<.003);
    if(tone==='acoustic')assert.equal(live.filters.length,original.filters.length);
    else{
      assert.equal(live.filters.length,original.filters.length+6);
      assert.ok(live.filters.slice(1).every(events=>events.length===2&&events[1][1]>events[0][1]));
    }
  }
}
assert.equal(sanitize({...newProject(),liveFeel:true}).liveFeel,true);
assert.equal(sanitize({...newProject(),liveFeel:undefined,nylonFeel:true}).liveFeel,true);
assert.equal(sanitize({...newProject(),liveFeel:false,nylonFeel:true}).liveFeel,false);
assert.equal(sanitize({...newProject(),liveFeel:undefined}).liveFeel,false);
console.log('PASS: previous sound is default; optional repeat smoothing affects only fast repeated ordinary strokes without changing samples, strings or timing');
console.log('PASS: live mode on all 8 tones, light-pick samples or electric transient filters, stable notes and beat boundaries, legacy nylon setting migration');

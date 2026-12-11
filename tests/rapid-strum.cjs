// Run: node tests/rapid-strum.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const definitions=html.match(/const CHORDS = \{[\s\S]*?\n\};/)[0];
const source=fs.readFileSync(path.join(base,'studio.js'),'utf8').replace('window.GuitarStudio={','window.__test={strokePlan,guitarNotes,chord,engine,newProject};window.GuitarStudio={');
const requests=[];
const window={addEventListener(){},GuitarSamples:{sample(tone,s,m,art,map,variant){requests.push({s,m,art,variant});return {buffer:{duration:4},rate:1};}}};
const sandbox={window,document:{getElementById(){return {addEventListener(){}}}},localStorage:{getItem(){return null}},setTimeout,clearTimeout};
vm.runInNewContext(definitions+'\n'+source,sandbox);
const {strokePlan,guitarNotes,chord,engine,newProject}=window.__test;
const c=chord(4,'maj'),down=guitarNotes(c,'D'),up=guitarNotes(c,'U');
assert.equal(down.length,6);
assert.deepEqual(Array.from(up,x=>x.s),Array.from(down,x=>x.s).reverse());
for(const bpm of [60,90,120,180,250]){
  const sixteenth=60/bpm/4,tick=60/bpm/8;
  const a=strokePlan(down,'D',1,null,bpm),b=strokePlan(up,'U',1+sixteenth,a,bpm);
  assert.equal(b.rapid,true);
  assert.ok(b.notes.length>=3&&b.notes.length<down.length);
  assert.ok(b.notes[0].vol<a.notes[0].vol);
  assert.ok(b.notes.every(n=>n.variant===1));
  assert.equal(b.notes[0].at,1+sixteenth);
  assert.ok(b.notes.at(-1).at<b.t+tick);
  const repeat=strokePlan(down,'D',1+sixteenth,a,bpm);
  assert.equal(repeat.notes.length,down.length);
  assert.equal(repeat.notes[0].variant,1);
  const accent=strokePlan(up,'u',1+sixteenth,a,bpm);
  assert.equal(accent.notes.length,up.length);
  assert.ok(accent.notes[0].vol>b.notes[0].vol);
  const fastest=strokePlan(down,'D',1+tick,a,bpm);
  assert.ok(fastest.notes.at(-1).at<fastest.t+tick);
}
// Exercise the actual shared engine with an AudioContext mock, including the
// cancelScheduledValues fallback used by browsers without cancelAndHoldAtTime.
function audioParam(){
  return {value:0,events:[],setValueAtTime(v,t){this.events.push(['set',v,t]);},linearRampToValueAtTime(v,t){this.events.push(['linear',v,t]);},exponentialRampToValueAtTime(v,t){this.events.push(['exp',v,t]);},cancelScheduledValues(t){this.events.push(['cancel',0,t]);}};
}
function node(){return {connect(){},disconnect(){}};}
const sources=[],gains=[];
const ac={destination:node(),currentTime:0,createGain(){const n={...node(),gain:audioParam()};gains.push(n);return n;},
  createDynamicsCompressor(){return {...node(),threshold:audioParam(),ratio:audioParam()};},
  createBiquadFilter(){return {...node(),frequency:audioParam(),Q:audioParam()};},
  createBufferSource(){const n={...node(),playbackRate:audioParam(),detune:audioParam(),stops:[],start(t){this.started=t;},stop(t){this.stops.push(t);}};sources.push(n);return n;}};
const p=newProject();p.tone='acoustic';p.bpm=120;p.enabled.drums=false;p.enabled.bass=false;
const e=engine(ac,p);
e.guitar(c,'D',1);
e.guitar(c,'U',1.125);
e.guitar(c,'D',1.25);
assert.equal(requests.length,6+4+6);
const firstHigh=sources[5];
assert.ok(firstHigh.stops.length===2&&firstHigh.stops[1]<1.15);
assert.ok(gains.some(g=>g.gain.events.some(x=>x[0]==='cancel')));
for(const s of sources)assert.ok(s.stops.every(t=>t>s.started));
assert.ok(requests.slice(6,10).every(r=>r.variant===1));
console.log('PASS: adjacent 16ths/32nds at 60–250 BPM; direction, accents, sample variation and smooth retriggering');

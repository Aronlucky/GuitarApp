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
function run(bpm,softRepeat,tone='acoustic',liveFeel=false,sequence=['D','D','u','D']){
  requests=[];const sources=[],gains=[],filters=[];
  const ac={destination:node(),currentTime:0,createGain(){const n={...node(),gain:audioParam()};gains.push(n);return n;},
    createStereoPanner(){return {...node(),pan:audioParam()};},
    createDynamicsCompressor(){return {...node(),threshold:audioParam(),ratio:audioParam()};},
    createBiquadFilter(){const n={...node(),frequency:audioParam(),Q:audioParam(),gain:audioParam()};filters.push(n);return n;},
    createWaveShaper(){return node();},
    createBufferSource(){const n={...node(),playbackRate:audioParam(),detune:audioParam(),start(t){this.started=t;},stop(t){this.ended=t;}};sources.push(n);return n;}};
  const p=newProject();p.tone=tone;p.bpm=bpm;p.enabled.drums=false;p.enabled.bass=false;p.softRepeat=softRepeat;p.liveFeel=liveFeel;
  const e=engine(ac,p),dt=60/bpm/4;
  sequence.forEach((action,i)=>e.guitar(c,action,1+i*dt));
  const noteGains=gains.filter(g=>g.gain.events.some(x=>x[0]==='linear'));
  return {requests:[...requests],starts:sources.filter((_,i)=>tone!=='chorus'||i%2===0).map(s=>s.started),ends:sources.filter((_,i)=>tone!=='chorus'||i%2===0).map(s=>s.ended),notes:noteGains.map(n=>n.gain.events),filters:filters.map(f=>f.frequency.events)};
}

const attack=events=>events.find(x=>x[0]==='linear');
for(const bpm of [60,90,120,164,180,250]){
  const normal=run(bpm,false),smooth=run(bpm,true);
  assert.deepEqual(normal,run(bpm,undefined));
  assert.deepEqual(normal.requests,smooth.requests);
  assert.deepEqual(normal.starts,smooth.starts);
  assert.equal(smooth.notes.length,24);
  for(let i=0;i<24;i++){
    const a=attack(normal.notes[i]),b=attack(smooth.notes[i]);
    if(i>=6&&i<12&&bpm>=90){
      assert.ok(b[1]<a[1]&&b[1]>=a[1]*.90);
      assert.ok(b[2]>a[2]);
    }
    if(i<6||i>=12&&i<18)assert.deepEqual(a,b);
  }
  for(const tone of ['acoustic','nylon','clean','bright','chorus','crunch','drive','muted']){
    for(const direction of ['D','U']){
      const seq=['D',direction,'D',direction];
      const plain=run(bpm,false,tone,false,seq),live=run(bpm,false,tone,true,seq);
      assert.equal(live.requests.length,24);
      assert.deepEqual(live.starts,plain.starts);
      for(let j=0;j<4;j++){
        const start=j*6;
        assert.ok(Math.abs(live.starts[start]-1-j*15/bpm)<1e-8);
        assert.deepEqual(live.requests.slice(start,start+6).map(x=>x.s),
          seq[j]==='U'?[5,4,3,2,1,0]:[0,1,2,3,4,5]);
        if(bpm>=90)assert.ok(live.requests.slice(start,start+6).every(x=>x.art==='strum'||tone==='acoustic'&&seq[j]==='D'&&x.art==='accent'));
      }
      if(bpm>=120&&tone!=='muted'){
        for(let i=0;i<6;i++){
          const next=direction==='D'?6+i:11-i;
          assert.ok(live.ends[i]>live.starts[next]+.25,'short overlap on '+tone);
          assert.ok(attack(live.notes[next])[2]-live.starts[next]<.002);
        }
      }
    }
  }
}
assert.equal(sanitize({...newProject(),liveFeel:undefined,nylonFeel:true}).liveFeel,true);
assert.equal(sanitize({...newProject(),liveFeel:false,nylonFeel:true}).liveFeel,false);
assert.equal(sanitize({...newProject(),liveFeel:undefined}).liveFeel,false);
console.log('PASS: full strokes, unmuted attack layers, release overlap, opt-in smoothing and legacy projects');

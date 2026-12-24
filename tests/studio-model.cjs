// Run with: node tests/studio-model.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = path.join(__dirname,'..');
const src = fs.readFileSync(path.join(base,'studio.js'),'utf8').replace(
  'window.GuitarStudio={',
  'window.__test={cleanBassLine,parseBassLine,bassLineText,importLyrics,cleanLyrics,transferParts,moveChord,moveGroup,scaleChords,frets,INTERVALS,SCALES,chord,pc,sanitize,newProject,atChord};window.GuitarStudio={'
);
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const chordDefinitions=html.match(/const CHORDS = \{[\s\S]*?\n\};/)[0];
const sandbox={document:{getElementById(){return {addEventListener(){}}}},window:{addEventListener(){}},localStorage:{getItem(){return null}}};
vm.runInNewContext(chordDefinitions+'\n'+src,sandbox);
const {scaleChords,frets,INTERVALS,SCALES,chord,pc,sanitize,newProject,atChord}=sandbox.window.__test;
let checked=0;
for(let r=0;r<12;r++)for(const [kind,ints] of Object.entries(INTERVALS)){
  const f=frets(chord(r,kind))?.f;
  assert.ok(f, 'Missing voicing: '+r+' '+kind);
  assert.equal(f.length,6);
  const notes=[...new Set(f.flatMap((v,i)=>v<0?[]:[pc([40,45,50,55,59,64][i]+v)]))].sort((a,b)=>a-b);
  assert.equal(notes.join(','),ints.map(i=>pc(r+i)).sort((a,b)=>a-b).join(','),r+' '+kind);
  checked++;
}
for(let r=0;r<12;r++)for(const [mode,scale] of Object.entries(SCALES))for(const seventh of [false,true]){
  const chords=scaleChords(r,mode,seventh);
  assert.equal(chords.length,7);
  for(let i=0;i<7;i++){
    const c=chords[i].c;
    assert.equal(c.root,pc(r+scale[i]));
    assert.ok(frets(c),c.name);
    assert.equal(INTERVALS[c.kind].join(','),Array.from({length:seventh?4:3},(_,j)=>pc(scale[(i+2*j)%7]-scale[i])).join(','));
    checked++;
  }
}
const p=newProject();
p.bars[0].chords.push({at:12,c:chord(7,'maj')});
p.bars[0].guitar[3]='2';
p.bars[0].drums.k[5]=2;
p.bars[0].bassNote=-1;
p.bars[0].tone='swell';
p.bars[0].guitar[0]='1:13';
const q=sanitize(JSON.parse(JSON.stringify(p)));
assert.equal(q.bars[0].bassNote,-1);
assert.equal(q.bars[0].tone,'swell');
assert.equal(q.bars[0].guitar[0],'1:13');
assert.equal(atChord(q.bars[0],11).root,0);
assert.equal(atChord(q.bars[0],12).root,7);
assert.equal(q.bars[0].guitar[3],'2');
assert.equal(q.bars[0].drums.k[5],2);
assert.throws(()=>sanitize({bars:[]}));
console.log('PASS:',checked,'chord/scale voicings; project round-trip and validation');
const timed=newProject();
timed.bars[0].stretch=1.032;
timed.bars.push({...timed.bars[0],stretch:.985});
timed.ring=0;
const restored=sanitize(JSON.parse(JSON.stringify(timed)));
assert.equal(restored.ring,0);
assert.equal(restored.bars[1].stretch,.985);
const timeline=sandbox.window.GuitarStudio.clock(restored);
assert.ok(Math.abs(timeline.total-2.4*(1.032+.985))<1e-10);
for(let i=-32;i<193;i+=.25)assert.ok(Math.abs(timeline.ticks(timeline.seconds(i))-i)<1e-8);
assert.equal(sanitize({...timed,ring:undefined}).ring,75);
assert.equal(sanitize({...timed,ring:321}).ring,100);
console.log('PASS: tempo map, seeks, loops, count-in and resonance persistence');

const {sections,tabHTML}=sandbox.window.GuitarStudio;
const duet=newProject();
duet.tracks.push({...duet.tracks[0]});
duet.bars=Array.from({length:10},(_,i)=>({
  section:i===0?'Intro':i===8?' Verse ':undefined,
  guitar:['1:12'],parts:[{guitar:['6:0','2:10']}]
}));
const score=sanitize(JSON.parse(JSON.stringify(duet)));
assert.deepEqual(JSON.parse(JSON.stringify(sections(score))),[
  {name:'Intro',start:0,end:8},{name:'Verse',start:8,end:10}
]);
assert.match(tabHTML(score,0,0),/<em>12<\/em>/);
assert.doesNotMatch(tabHTML(score,0,1),/<em>12<\/em>/);
assert.match(tabHTML(score,0,1),/<em>0<\/em>/);
assert.match(tabHTML(score,0,1),/data-gt="1"/);
assert.equal(sections(newProject()).length,1);
console.log('PASS: section markers and independent six-string tabs');

const sequence={bars:[{chords:[{at:0,c:'A'},{at:8,c:'B'}]},{chords:[{at:0,c:'C'},{at:16,c:null}]}]};
const slots=sequence.bars.flatMap(b=>b.chords);
sandbox.window.__test.moveChord(sequence,0,slots[0],slots[2]);
assert.deepEqual(slots.map(x=>x.c),['B','C','A',null]);
sandbox.window.__test.moveChord(sequence,0,slots[2],slots[0]);
sandbox.window.__test.moveChord(sequence,0,slots[1],slots[3]);
assert.deepEqual(slots.map(x=>x.c),['A',null,'C','B']);
assert.deepEqual(slots.map(x=>x.at),[0,8,0,16]);
console.log('PASS: chord movement across bars, pauses and timing');

const groupProject={beats:4,bars:['A','B','C','D'].map(c=>({
  chords:[{at:0,c}],parts:[{chords:[{at:0,c}]}]
}))};
groupProject.bars[1].parts[0].chords.push({at:16,c:'E'});
const secondLane=()=>groupProject.bars.map(b=>b.parts[0].chords);
const firstTwo=new Set(secondLane().slice(0,2).flat());
const group=sandbox.window.__test.moveGroup(groupProject,1,firstTwo,64);
assert.deepEqual(JSON.parse(JSON.stringify(secondLane())),[
  [{at:0,c:'C'}],[{at:0,c:'D'}],[{at:0,c:'A'}],[{at:0,c:'B'},{at:16,c:'E'}]
]);
assert.equal(group.placed.size,3);
assert.deepEqual(groupProject.bars.map(b=>b.chords[0].c),['A','B','C','D']);
const lastTwo=new Set(secondLane()[3]);
sandbox.window.__test.moveGroup(groupProject,1,lastTwo,16);
assert.deepEqual(JSON.parse(JSON.stringify(secondLane().slice(0,2))),[
  [{at:0,c:'C'},{at:16,c:'B'}],[{at:0,c:'E'},{at:16,c:'C'}]
]);
console.log('PASS: grouped chord durations, split notes and isolated lanes');

const {transferParts}=sandbox.window.__test;
const backing={beats:4,bars:[{parts:[{chords:[{at:0,c:{name:'A'}},{at:16,c:null}]}]}]};
const changes=transferParts(backing,1,0,1,3)[0].chords;
assert.equal(changes[1].at,12);
assert.equal(changes[1].c,null);
changes[0].c.name='B';
assert.equal(backing.bars[0].parts[0].chords[0].c.name,'A');
backing.bars[0].parts[0].chords[1].at=1;
assert.throws(()=>transferParts(backing,1,0,1,1));
console.log('PASS: independent chord copies, meter conversion and collision protection');

const melody=[Array(32).fill('-'),Array(32).fill('-')];
for(let i=0;i<32;i+=4)melody[0][i]='2:'+i/4;
melody[1][8]='D';
melody[1][13]='U';
const source={beats:4,bars:melody.map(guitar=>({parts:[{chords:[{at:0,c:null}],guitar}]}))};
const copied=transferParts(source,1,0,2,4,true);
for(let i=0;i<2;i++){
  assert.equal(copied[i].guitar.join(','),melody[i].join(','));
  assert.notEqual(copied[i].guitar,melody[i]);
}
assert.equal(transferParts(source,1,0,2,4,false)[0].guitar,undefined);
const stretched=transferParts(source,1,0,2,3,true);
assert.equal(stretched[0].guitar[21],'2:7');
assert.equal(stretched[1].guitar[6],'D');
assert.equal(stretched[1].guitar[10],'U');
melody[1][12]='D';
assert.throws(()=>transferParts(source,1,1,2,1,true),/Ноты или удары/);
console.log('PASS: per-bar guitar notes and strums, same-meter timing and meter conversion');

// Published charts retain fractional beat positions and actual guitar shapes.
{
  const {score}=sandbox.window.GuitarStudio;
  const p=newProject();
  p.bars[0].section='A';
  p.bars[0].chords=[{at:0,c:chord(0,'maj')},{at:5,c:null},{at:9,c:chord(2,'min')}];
  p.bars.push({...p.bars[0],section:'B'});
  const out=score(p);
  assert.equal(out.total,8);
  assert.equal(out.sections.length,2);
  assert.equal(out.events[1].start,5/8);
  assert.equal(out.events[1].len,4/8);
  assert.equal(out.events[1].shape,null);
  assert.equal(out.events[2].shape.f.length,6);
  assert.equal(out.events[3].start,4);
  assert.equal(out.events.at(-1).start+out.events.at(-1).len,out.total);
}
console.log('PASS: published song charts retain chord positions and guitar shapes');

// Imported and authored lyrics follow the bar clock, independent of guitar changes.
{
  const {importLyrics}=sandbox.window.__test;
  const p=newProject();
  p.bars.push({...p.bars[0]});
  importLyrics(p,{events:[{start:0},{start:2},{start:4}],lines:[
    {start:0,segs:[{chord:null,text:'Intro'},{chord:'C',beats:2,text:'First',ev:0},{chord:'G',beats:2,text:'Second',ev:1}]},
    {start:4,segs:[{chord:'C',beats:4,text:'Third',ev:2}]}
  ]});
  assert.equal(p.bars[0].lyrics[0].text,'Intro First');
  assert.equal(p.bars[0].lyrics[1].at,16);
  assert.equal(p.bars[1].lyrics[0].text,'Third');
  p.bars[0].lyrics.push({at:5,text:'Between'});
  const round=sanitize(JSON.parse(JSON.stringify(p)));
  const out=sandbox.window.GuitarStudio.score(round);
  assert.equal(out.events[1].start,5/8);
  assert.equal(out.lines[0].segs[1].text,'Between');
  assert.equal(out.lines[0].lyric,true);
  assert.equal(out.lines[1].segs[0].text,'Third');
  assert.equal(out.total,8);
  assert.equal(out.events.at(-1).start+out.events.at(-1).len,out.total);
}
console.log('PASS: lyric import, timing, serialization and published karaoke');
// Custom bass remains optional and survives project import/export.
{
  const {cleanBassLine,parseBassLine,bassLineText}=sandbox.window.__test;
  const p=newProject();
  assert.equal(sanitize(p).bars[0].bassLine,undefined);
  p.bars[0].bassLine=parseBassLine('1:A2:8:1.2 5:C3:4:0.8 29:E3:8',32);
  assert.equal(p.bars[0].bassLine[0].n,45);
  assert.equal(p.bars[0].bassLine[0].d,4);
  assert.equal(p.bars[0].bassLine[2].d,4);
  assert.deepEqual(parseBassLine(bassLineText(p.bars[0]),32),p.bars[0].bassLine);
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(p))).bars[0].bassLine,p.bars[0].bassLine);
  assert.equal(cleanBassLine([{at:0,n:100,d:4}],32).length,0);
  assert.throws(()=>parseBassLine('33:A2:4',32));
  console.log('PASS: independent bass notes, duration, dynamics and legacy compatibility');
}
// Local mix gain preserves legacy defaults and individual track automation fields.
{const p=newProject();p.bars[0].mixGain=2.4;p.tracks.push({...p.tracks[0]});p.bars[0].parts=[{...p.bars[0],mixGain:.75}];let q=sanitize(p);assert.equal(q.bars[0].mixGain,2.4);assert.equal(q.bars[0].parts[0].mixGain,.75);assert.equal(sanitize(q).bars[0].parts[0].mixGain,.75);p.bars[0].mixGain=1;assert.equal(sanitize(p).bars[0].mixGain,undefined);p.bars[0].mixGain=9;assert.equal(sanitize(p).bars[0].mixGain,3);console.log('PASS: per-bar guitar gain, lane isolation and default compatibility');}

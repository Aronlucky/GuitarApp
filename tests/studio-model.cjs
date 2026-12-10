// Run with: node tests/studio-model.cjs
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = path.join(__dirname,'..');
const src = fs.readFileSync(path.join(base,'studio.js'),'utf8').replace(
  'window.GuitarStudio={',
  'window.__test={scaleChords,frets,INTERVALS,SCALES,chord,pc,sanitize,newProject,atChord};window.GuitarStudio={'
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
const q=sanitize(JSON.parse(JSON.stringify(p)));
assert.equal(atChord(q.bars[0],11).root,0);
assert.equal(atChord(q.bars[0],12).root,7);
assert.equal(q.bars[0].guitar[3],'2');
assert.equal(q.bars[0].drums.k[5],2);
assert.throws(()=>sanitize({bars:[]}));
console.log('PASS:',checked,'chord/scale voicings; project round-trip and validation');

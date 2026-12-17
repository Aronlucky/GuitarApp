const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root={addEventListener(){}};
const context=vm.createContext({
  window:{addEventListener(){}},document:{getElementById(){return root;}},
  localStorage:{getItem(){return null;}}
});
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
vm.runInContext(read('studio.js'),context);
context.GuitarStudio=context.window.GuitarStudio;
vm.runInContext(read('melody.js').replace('window.GuitarMelody=',`
  window.model={seed,resize,restore};
  window.check=(tonic,mode,i)=>{
    state=seed(i);state.tonic=tonic;state.mode=mode;
    state.rows[0]=[0,1,2,3,4,5,6,7];
    state.rows[1]=variant(1);
    return project();
  };
  window.GuitarMelody=`),context);
for(let k=0;k<12;k++)for(const mode of ['minor','major'])for(let i=0;i<3;i++){
  const p=context.window.check(k,mode,i);
  assert.equal(p.tracks.length,2);
  assert.equal(p.bars.length,8);
  const steps=mode==='major'?[0,2,4,5,7,9,11,12]:[0,2,3,5,7,8,10,12];
  const pitches=p.bars[0].guitar.filter(x=>x!=='-').map(code=>{
    const [s,f]=code.split(':').map(Number);
    assert.ok(f>=0&&f<=24);
    return [40,45,50,55,59,64][6-s]+f;
  });
  assert.equal(pitches[0]%12,k);
  assert.deepEqual(Array.from(pitches,x=>x-pitches[0]),steps);
  assert.ok(p.bars.every(b=>b.parts[0].guitar.includes('D')));
}
console.log('PASS: melody positions, 24 keys and three presets');

const {seed,resize,restore}=context.window.model;
const draft=seed(1,4);
context.localStorage.getItem=()=>JSON.stringify(draft);
assert.equal(restore().rows.length,4);
resize(draft,64);
assert.equal(restore().chords.length,64);
assert.notEqual(draft.rows[0],draft.rows[4]);
assert.deepEqual(draft.rows[0],draft.rows[4]);
resize(draft,12);
assert.equal(restore().rows.length,12);
console.log('PASS: legacy draft, expansion and shortening');

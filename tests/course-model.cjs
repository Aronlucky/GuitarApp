// Run with: node tests/course-model.cjs
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=path.join(__dirname,'..');
const makeRoot=()=>({innerHTML:'',events:{},addEventListener(name,cb){this.events[name]=cb;},querySelector(){return null;},querySelectorAll(){return [];}});
const roots={'view-studio':makeRoot(),'view-course':makeRoot()};
const memory=new Map();
const sandbox={
  document:{getElementById(name){return roots[name];}},
  window:{addEventListener(){},scrollTo(){}},
  localStorage:{getItem(k){return memory.get(k)||null;},setItem(k,v){memory.set(k,v);}},
  esc:s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
  diagramSVG:()=>'<svg></svg>',toast(){},history:{replaceState(){}},show(){}
};
const studio=fs.readFileSync(path.join(base,'studio.js'),'utf8');
const course=fs.readFileSync(path.join(base,'course.js'),'utf8').replace(
  'window.GuitarCourse={',
  'window.__courseTest={makeSong,sanitizeDraft,DEFAULT,LESSONS,singleChord,getDraft:()=>draft};window.GuitarCourse={'
);
vm.runInNewContext(studio+'\n'+course,sandbox);
const {makeSong,sanitizeDraft,DEFAULT,LESSONS,singleChord,getDraft}=sandbox.window.__courseTest;
const model=sandbox.window.GuitarStudio.course;
const draft=sanitizeDraft(DEFAULT);
assert.equal(LESSONS.length,7);
for(let key=0;key<12;key++)for(const mode of ['major','minor','harmonic']){
  const d=sanitizeDraft({...draft,key,mode,separate:true,form:'ABAB',degrees:[0,4,5,3],chorus:[3,0,4,5]});
  const song=makeSong(d);
  const names=model.scale(key,mode).map(x=>x.c.name);
  assert.equal(song.bars.length,16);
  assert.equal(song.bars[0].chords[0].c.name,names[0]);
  assert.equal(song.bars[4].chords[0].c.name,names[3]);
  assert.equal(song.bars[8].chords[0].c.name,names[0]);
  assert.equal(song.bars[0].guitar[0],'B');
  assert.equal(song.bars[4].guitar[0],'D');
  assert.ok(song.bars[0].drums.s.every(v=>!v));
  assert.equal(song.bars[4].drums.s[8],1);
  assert.equal(song.bars[0].guitar.length,32);
  assert.equal(makeSong(d,'harmony').bars[0].chords[0].c.name,names[0]);
  const verse=makeSong(d,'verse');
  assert.equal(verse.bars.length,4);
  assert.equal(verse.enabled.drums,true);
  assert.equal(verse.bars[0].guitar[0],'B');
  assert.equal(verse.bars[0].drums.s[8],0);
  assert.equal(makeSong(d,'drumsOnly').enabled.guitar,false);
  assert.equal(makeSong(d,'drumsOnly').bars.length,2);
  assert.equal(singleChord(key,mode).bars[0].chords[0].c.name,names[0]);
}
const invalid=sanitizeDraft({lesson:999,key:-2,bpm:1000,mode:'bad',degrees:[0,1,222,3],answers:{0:1,1:1},title:'<test>'});
assert.equal(invalid.lesson,6);assert.equal(invalid.key,0);assert.equal(invalid.bpm,160);assert.equal(invalid.mode,'major');
assert.equal(invalid.completed.join(','),'0');assert.equal(invalid.degrees[2],5);
const root=roots['view-course'];
const click=(action,value)=>root.events.click({target:{closest(){return {dataset:{gc:action,value:String(value)}};}}});
sandbox.window.GuitarCourse.open();
for(let i=0;i<7;i++){
  click('lesson',i);
  assert.ok(root.innerHTML.includes(LESSONS[i].title));
  assert.ok(root.innerHTML.includes(LESSONS[i].question));
  click('answer',LESSONS[i].correct);
  assert.ok(getDraft().completed.includes(i));
}
assert.equal(getDraft().completed.length,7);
assert.equal(JSON.parse(memory.get('ga.course.v1')).completed.length,7);
assert.ok(root.innerHTML.includes('Сохранить в Студию'));
console.log('PASS: 36 keys/modes, arrangement, preview variants, all 7 lessons, quiz and saved progress');

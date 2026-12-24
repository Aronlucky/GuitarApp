/* Original, locally stored compositions. All timing is integer 32nd-note ticks. */
(() => {
  'use strict';
  const root = document.getElementById('view-studio');
  if (!root) return;
  const $s = s => root.querySelector(s);
  const all = s => [...root.querySelectorAll(s)];
  const copy = x => JSON.parse(JSON.stringify(x));
  const bound = (x,a,b) => Math.min(b,Math.max(a,x));
  const pc = n => ((n % 12) + 12) % 12;
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  const KEY = 'ga.studio.v1', MAX = 256, TICKS = 8;
  const NOTES = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const QUAL = {maj:'',min:'m',dim:'dim',aug:'aug',maj7:'maj7',min7:'m7',dom7:'7',half:'m7♭5',dim7:'dim7',sus2:'sus2',sus4:'sus4',add9:'add9',power:'5'};
  const INTERVALS = {maj:[0,4,7],min:[0,3,7],dim:[0,3,6],aug:[0,4,8],maj7:[0,4,7,11],min7:[0,3,7,10],dom7:[0,4,7,10],half:[0,3,6,10],dim7:[0,3,6,9],sus2:[0,2,7],sus4:[0,5,7],add9:[0,2,4,7],power:[0,7]};
  const SCALES = {major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],harmonic:[0,2,3,5,7,8,11]};
  const MODES = {major:'Мажор',minor:'Натуральный минор',harmonic:'Гармонический минор'};
  const ROMAN = ['I','II','III','IV','V','VI','VII'];
  const OPEN_MIDI = [40,45,50,55,59,64];
  const SOUNDS = {
    acoustic:{name:'Акустика · сталь',cut:8500,decay:1.4,drive:0},
    nylon:{name:'Классика · нейлон',cut:3500,decay:1.1,drive:0},
    clean:{name:'Электро · чистый',cut:5200,decay:2.1,drive:0},
    bright:{name:'Электро · яркий',cut:9500,decay:1.8,drive:0,bright:true},
    chorus:{name:'Электро · хорус',cut:4700,decay:2.2,drive:0,chorus:true},
    crunch:{name:'Электро · crunch',cut:3600,decay:2.4,drive:7},
    drive:{name:'Электро · overdrive',cut:2700,decay:2.7,drive:22},
    hall:{name:'Электро · хорус + зал',cut:6900,decay:2.6,drive:1.55,space:true},
    boost:{name:'Электро · бустер + зал',cut:5600,decay:2.5,drive:2.75,space:true},
    harmonic:{name:'Электро · октавный фидбэк',cut:4200,decay:3.6,drive:1.35,space:true},
    swell:{name:'Электро · плавное вступление',cut:3900,decay:3.6,drive:1.35,space:true},
    muted:{name:'Электро · palm mute',cut:1700,decay:.18,drive:5}
  };
  const DRUMS = [['k','Бочка'],['s','Малый'],['h','Хэт'],['o','Откр. хэт'],['t','Том'],['T','Низ. том'],['c','Крэш'],['tb','Бубен']];
  const TOOLS = [['D','↓','Удар вниз'],['U','↑','Удар вверх'],['d','⇣','Акцент вниз'],['u','⇡','Акцент вверх'],['x','×','Приглушённый удар'],['B','Б','Басовая струна'],...Array.from({length:6},(_,i)=>[String(i+1),String(i+1),'Струна '+(i+1)]),['-','·','Пауза / ластик']];
  const validActions = new Set(TOOLS.map(x=>x[0]));
  const label = c => c ? (c.name || NOTES[c.root]+QUAL[c.kind]) : '—';
  const chord = (r,k,n) => ({root:pc(r),kind:k,name:(n||NOTES[pc(r)])+QUAL[k]});
  function scaleChords(key,mode,seventh=false) {
    const scale=SCALES[mode], letters='CDEFGAB', naturals=[0,2,4,5,7,9,11];
    const letterStart=letters.indexOf(NOTES[key][0]);
    return scale.map((d,i)=>{
      const r=pc(key+d), intervals=Array.from({length:seventh?4:3},(_,j)=>pc(scale[(i+2*j)%7]-d));
      const kind=Object.keys(INTERVALS).find(k=>INTERVALS[k].join(',')===intervals.join(','));
      const l=(letterStart+i)%7, diff=pc(r-naturals[l]), name=letters[l]+({0:'',1:'♯',2:'♯♯',10:'♭♭',11:'♭'}[diff]||'');
      return {c:chord(r,kind,name),degree:(['min','min7','minmaj7','dim','half','dim7'].includes(kind)?ROMAN[i].toLowerCase():ROMAN[i])+(kind==='dim'||kind==='dim7'?'°':kind==='half'?'ø':kind==='aug'||kind==='augmaj7'?'+':'' )};
    });
  }
  // Movable E/A shapes, with familiar open forms preferred when their pitch sets match.
  function frets(c) {
    if(!c) return null;
    if(c.f)return {f:c.f,b:0};
    const target=INTERVALS[c.kind].map(i=>pc(c.root+i)).sort((a,b)=>a-b).join(',');
    const common=typeof CHORDS!=='undefined'?CHORDS[c.name.replace(/♯/g,'#').replace(/♭/g,'b')]:null;
    const matches=f=>[...new Set(f.flatMap((v,i)=>v<0?[]:[pc(OPEN_MIDI[i]+v)]))].sort((a,b)=>a-b).join(',')===target;
    if(common&&matches(common[0])) return {f:common[0].slice(),b:common[1]||0};
    const e=pc(c.root-4), a=pc(c.root-9);
    const E={maj:[0,2,2,1,0,0],min:[0,2,2,0,0,0],maj7:[0,2,1,1,0,0],min7:[0,2,0,0,0,0],dom7:[0,2,0,1,0,0],sus4:[0,2,2,2,0,0],sus2:[0,2,2,-1,0,2],add9:[0,2,2,1,0,2],power:[0,2,2,-1,-1,-1],aug:[0,3,2,1,1,0]};
    const A={maj:[-1,0,2,2,2,0],min:[-1,0,2,2,1,0],maj7:[-1,0,2,1,2,0],min7:[-1,0,2,0,1,0],dom7:[-1,0,2,0,2,0],sus2:[-1,0,2,2,0,0],sus4:[-1,0,2,2,3,0],power:[-1,0,2,2,-1,-1],dim:[-1,0,1,2,1,-1],half:[-1,0,1,0,1,-1],dim7:[-1,0,1,-1,1,-1],aug:[-1,0,3,2,2,-1]};
    const candidates=[];
    for(const [map,base] of [[E,e],[A,a]]){
      if(!map[c.kind] || c.kind==='dim7') continue;
      const f=map[c.kind].map(v=>v<0?-1:v+base);
      if(matches(f)) candidates.push(f);
    }
    if(c.kind==='dim7'){const b=a||12; candidates.push([-1,b,b+1,b-1,b+1,-1]);}
    // Augmented major seventh is handled by its own voicing.
    if(c.kind==='augmaj7') candidates.push([-1,a,a+3,a+1,a+2,-1]);
    if(c.kind==='minmaj7') candidates.push([e,e+2,e+1,e,e,e],[-1,a,a+2,a+1,a+1,a]);
    candidates.sort((x,y)=>Math.max(...x)-Math.max(...y));
    const f=candidates.find(matches);
    if(!f) return null;
    return {f,b:0};
  }
  // The III+ chord of harmonic minor also has an augmented-major seventh.
  QUAL.augmaj7='augMaj7'; INTERVALS.augmaj7=[0,4,8,11];
  QUAL.minmaj7='mMaj7'; INTERVALS.minmaj7=[0,3,7,11];
  const defaultBar = (beats=4,c=chord(0,'maj')) => {
    const len=beats*TICKS, guitar=Array(len).fill('-'), drums={};
    for(let i=0;i<len;i+=4) guitar[i]=i%8===0?'D':'U';
    for(const [k] of DRUMS) drums[k]=Array(len).fill(0);
    for(let i=0;i<len;i+=4) drums.h[i]=1;
    for(let i=0;i<beats;i++) drums[i%2?'s':'k'][i*8]=1;
    return {chords:[{at:0,c}],guitar,drums};
  };
  const newProject = (title='Новая песня')=>({id:id(),title,bpm:100,beats:4,key:0,mode:'major',tone:'acoustic',ring:75,tracks:[trackInfo()],softRepeat:false,liveFeel:true,vol:{guitar:75,drums:55,bass:45},enabled:{guitar:true,drums:true,bass:false},bars:[defaultBar()]});
  let lane=0, fret='';
  const trackInfo=(tone='acoustic')=>({tone,level:85,pan:0,on:true});
  const part=(b,i=lane)=>i?b.parts[i-1]:b;
  const toneAt=(p,b,i)=>part(b,i).tone||p.tracks?.[i]?.tone||p.tone;
  const noteCode=x=>typeof x==='string'&&/^[1-6]:(?:[0-9]|1[0-9]|2[0-4])$/.test(x);
  function cleanChord(c){
    if(!c||!Number.isInteger(c.root)||c.root<0||c.root>11||!Object.hasOwn(QUAL,c.kind))return null;
    if(Array.isArray(c.f)&&c.f.length===6&&c.f.every(n=>Number.isInteger(n)&&n>=-1&&n<=36))
      return {...chord(c.root,c.kind),f:c.f.slice(),name:String(c.name).replace(/[^A-Za-zА-Яа-яЁё0-9#♯♭ /()+-]/g,'').slice(0,30)};
    // Names are reconstructed from valid spelling, never arbitrary markup.
    const n=String(c.name||'').match(/^[A-G](?:♯♯|♭♭|♯|♭)?/)?.[0];
    const validNote=n&&pc([0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])]+[...n.slice(1)].reduce((a,x)=>a+(x==='♯'?1:-1),0))===c.root;
    return chord(c.root,c.kind,validNote?n:NOTES[c.root]);
  }
  // Vocal text belongs to song time, independently of the selected guitar or chord.
  function cleanLyrics(entries,len){
    const map=new Map();
    for(const x of Array.isArray(entries)?entries:[]){
      if(!Number.isInteger(x?.at)||x.at<0||x.at>=len||typeof x.text!=='string'||!x.text.trim())continue;
      map.set(x.at,[map.get(x.at),x.text.trim()].filter(Boolean).join(' ').slice(0,2000));
    }
    return [...map].sort((a,b)=>a[0]-b[0]).map(([at,text])=>({at,text}));
  }
  function importLyrics(p,parsed){
    const len=p.beats*TICKS,total=p.bars.length*len;
    if(!total)return;
    for(const ln of parsed.lines||[]){
      let tick=Math.round(ln.start*TICKS);
      for(const seg of ln.segs||[]){
        if(seg.text?.trim()){
          const t=bound(tick,0,total-1),b=p.bars[Math.floor(t/len)];
          (b.lyrics??=[]).push({at:t%len,text:seg.text});
        }
        if(seg.chord!=null)tick=Math.round(((parsed.events?.[seg.ev]?.start??tick/TICKS)+seg.beats)*TICKS);
      }
    }
    for(const b of p.bars)if(b.lyrics)b.lyrics=cleanLyrics(b.lyrics,len);
  }
  // A custom bass line is monophonic. Positions and durations use the same grid as drums.
  function cleanBassLine(entries,len){
    const map=new Map();
    for(const x of Array.isArray(entries)?entries:[]){
      if(Number.isInteger(x?.at)&&x.at>=0&&x.at<len&&Number.isInteger(x.n)&&x.n>=28&&x.n<=64){
        map.set(x.at,{at:x.at,n:x.n,d:bound(Math.round(Number(x.d)||4),1,len-x.at),v:Number.isFinite(x.v)?bound(x.v,.1,1.5):1});
      }
    }
    const notes=[...map.values()].sort((a,b)=>a.at-b.at);
    notes.forEach((x,i)=>x.d=Math.min(x.d,(notes[i+1]?.at??len)-x.at));
    return notes;
  }
  function bassLineText(b){return (b.bassLine||[]).map(x=>[x.at+1,NOTES[x.n%12].replace('♯','#').replace('♭','b')+(Math.floor(x.n/12)-1),x.d,x.v].join(':')).join(' ')}
  function parseBassLine(s,len){
    if(!s.trim())return [];
    const result=[];
    for(const token of s.trim().split(/\s+/)){
      const m=token.match(/^(\d+):([A-G])([#b]?)(\d):([1-9]\d*)(?::(\d+(?:\.\d+)?))?$/i);
      if(!m)throw Error('Формат баса: 1:A2:4 5:C3:4');
      const n=(+m[4]+1)*12+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[m[2].toUpperCase()]+(m[3]==='#'?1:m[3]==='b'?-1:0);
      if(+m[1]<1||+m[1]>len||n<28||n>64)throw Error('Нота баса или позиция вне диапазона');
      result.push({at:+m[1]-1,n,d:+m[5],v:m[6]?+m[6]:1});
    }
    return cleanBassLine(result,len);
  }
  function sanitize(p){
    if(!p||!Array.isArray(p.bars)||!p.bars.length||p.bars.length>MAX)throw Error('Неверный формат проекта (1–256 тактов).');
    const q=newProject(String(p.title||'Без названия').slice(0,100));
    q.id=typeof p.id==='string'?p.id.slice(0,100):q.id;
    q.bpm=bound(Math.round(Number(p.bpm)||100),30,260);
    q.beats=[1,2,3,4,5,6,7,8,9,10,11,12].includes(p.beats)?p.beats:4;
    q.key=Number.isInteger(p.key)?pc(p.key):0;
    q.mode=Object.hasOwn(SCALES,p.mode)?p.mode:'major';
    q.tone=Object.hasOwn(SOUNDS,p.tone)?p.tone:'acoustic';
    q.tracks=(Array.isArray(p.tracks)&&p.tracks.length?p.tracks:[trackInfo(q.tone)]).slice(0,4).map(x=>({
      tone:Object.hasOwn(SOUNDS,x?.tone)?x.tone:q.tone,level:bound(Number(x?.level??85)||0,0,100),pan:bound(Number(x?.pan)||0,-100,100),on:x?.on!==false}));
    q.tone=q.tracks[0].tone;
    q.bassStyle=bassStyle(p);
    q.ring=Number.isFinite(p.ring)?bound(p.ring,0,100):75;
    q.softRepeat=p.softRepeat===true;
    q.liveFeel=typeof p.liveFeel==='boolean'?p.liveFeel:p.nylonFeel===true;
    for(const k in q.vol){q.vol[k]=bound(Number(p.vol?.[k]??q.vol[k])||0,0,100);q.enabled[k]=typeof p.enabled?.[k]==='boolean'?p.enabled[k]:q.enabled[k];}
    const len=q.beats*TICKS;
    function cleanPart(b){
      const bar=defaultBar(q.beats,null), map=new Map([[0,null]]);
      if(Array.isArray(b?.chords))for(const x of b.chords){if(Number.isInteger(x?.at)&&x.at>=0&&x.at<len)map.set(x.at,cleanChord(x.c));}
      bar.chords=[...map].sort((a,b)=>a[0]-b[0]).map(([at,c])=>({at,c}));
      bar.guitar=Array.from({length:len},(_,i)=>validActions.has(b?.guitar?.[i])||noteCode(b?.guitar?.[i])?b.guitar[i]:'-');
      if(Object.hasOwn(SOUNDS,b?.tone))bar.tone=b.tone;
      if(Number.isFinite(b?.mixGain)&&b.mixGain!==1)bar.mixGain=bound(b.mixGain,0,3);
      return bar;
    }
    q.bars=p.bars.map(b=>{
      const bar=cleanPart(b);
      const lyrics=cleanLyrics(b?.lyrics,len);if(lyrics.length)bar.lyrics=lyrics;
      if(typeof b?.section==='string'&&b.section.trim())bar.section=b.section.trim().slice(0,60);
      if(Number.isFinite(b?.stretch)&&b.stretch>=.85&&b.stretch<=1.15)bar.stretch=b.stretch;
      if(Number.isInteger(b?.bassNote)&&b.bassNote>=-1&&b.bassNote<=11)bar.bassNote=b.bassNote;
      if(Array.isArray(b?.bassLine))bar.bassLine=cleanBassLine(b.bassLine,len);
      bar.parts=q.tracks.slice(1).map((_,i)=>{const {drums,...a}=cleanPart(b?.parts?.[i]);return a;});
      for(const [k] of DRUMS)bar.drums[k]=Array.from({length:len},(_,i)=>([1,2].includes(b?.drums?.[k]?.[i])||(Number.isFinite(b?.drums?.[k]?.[i])&&b.drums[k][i]<0&&b.drums[k][i]>=-1.5))?b.drums[k][i]:0);
      return bar;
    });
    return q;
  }
  let projects=[], current, selected=0, picked=0, resolution=16, tool='D', palette='triads', looping=false;
  let undo=[],redo=[],storageOK=true,initialized=false;
  try{
    const saved=JSON.parse(localStorage.getItem(KEY)||'null');
    projects=(saved?.projects||[]).flatMap(p=>{try{return[sanitize(p)]}catch{return[]}});
    current=projects.find(p=>p.id===saved?.active);
  }catch{}
  if(!current){current=projects[0]||newProject();if(!projects.length)projects.push(current);}
  function persist(){
    try{localStorage.setItem(KEY,JSON.stringify({active:current.id,projects}));storageOK=true;}catch{storageOK=false;}
    const e=$s('#st-status');if(e)e.textContent=storageOK?'● Сохранено на устройстве':'Не удалось сохранить · экспортируйте JSON';
  }
  function mutate(fn){
    resetMarks();
    if(transport.running||transport.loading)stop(false);
    else stopPreview();
    undo.push(copy(current)); if(undo.length>40)undo.shift(); redo=[];
    fn(); selected=bound(selected,0,current.bars.length-1);picked=bound(picked,0,current.beats*8-1);
    ensureResolution();persist();render();
  }
  function restore(from,to){
    if(!from.length)return;resetMarks();stop(false);to.push(copy(current));
    const saved=from.pop(),i=projects.indexOf(current);projects[i]=current=saved;
    selected=bound(selected,0,current.bars.length-1);picked=0;ensureResolution();persist();render();
  }
  const whole=()=>current.bars[selected],bar=()=>part(whole());
  const atChord=(b,t)=>b.chords.reduce((c,x)=>x.at<=t?x.c:c,null);
  const step=()=>32/resolution;
  function ensureResolution(){
    lane=Math.min(lane,current.tracks.length-1);const b=bar(), events=[picked,...b.chords.map(x=>x.at),...b.guitar.flatMap((v,i)=>v!=='-'?[i]:[]),...DRUMS.flatMap(([k])=>whole().drums[k].flatMap((v,i)=>v?[i]:[]))];
    while(resolution<32&&events.some(i=>i%step()))resolution*=2;
  }
  function chooseBar(i){
    const previous=selected;
    selected=i;picked=0;ensureResolution();render();
    if(!$s('[data-bar="'+previous+'"]')&&motionAllowed()){
      const offset=previous<i?14:-14;
      $s('.st-bars').animate([{opacity:.55,transform:'translateX('+offset+'px)'},{opacity:1,transform:'none'}],
        {duration:185,easing:'ease-out'});
    }
  }
  function setChord(c){mutate(()=>{const b=bar();b.chords=b.chords.filter(x=>x.at!==picked);b.chords.push({at:picked,c:copy(c)});b.chords.sort((a,b)=>a.at-b.at);});if(c)preview(c);}
  function addBar(c){
    if(current.bars.length>=MAX){toast('Максимум 256 тактов');return;}
    mutate(()=>{const next=copy(whole());delete next.section;delete next.lyrics;part(next).chords=[{at:0,c:c===undefined?copy(atChord(bar(),0)):copy(c)}];current.bars.splice(selected+1,0,next);selected++;picked=0;});
  }
  function duplicateBar(){if(current.bars.length>=MAX)return;mutate(()=>{const next=copy(whole());delete next.section;current.bars.splice(selected+1,0,next);selected++;picked=0;});}
  function moveBar(d){const j=selected+d;if(j<0||j>=current.bars.length)return;mutate(()=>{const a=whole(),b=current.bars[j];
    [a.section,b.section]=[b.section,a.section];
    [current.bars[selected],current.bars[j]]=[b,a];selected=j;});}
  function changeMeter(n){if(n===current.beats)return;mutate(()=>{current.beats=n;const len=n*8;for(const main of current.bars){for(const b of [main,...main.parts||[]]){b.chords=b.chords.filter(x=>x.at<len);b.guitar=Array.from({length:len},(_,i)=>b.guitar[i]||'-');}const b=main;if(b.bassLine)b.bassLine=cleanBassLine(b.bassLine,len);if(b.lyrics)b.lyrics=cleanLyrics(b.lyrics.map(x=>({...x,at:Math.min(x.at,len-1)})),len);for(const [k] of DRUMS)b.drums[k]=Array.from({length:len},(_,i)=>b.drums[k][i]||0);}});}
  function guitarPreset(p){
    mutate(()=>{const b=bar(),len=current.beats*8;b.guitar=Array(len).fill('-');
      for(let i=0;i<len;i++){
        if(p==='quarter'&&i%8===0)b.guitar[i]='D';
        if(p==='eighth'&&i%4===0)b.guitar[i]=i%8?'U':'D';
        if(p==='sixteenth'&&i%2===0)b.guitar[i]=i%4?'U':'D';
        if(p==='folk'&&i%4===0)b.guitar[i]=['D','-','D','U','-','U','D','U'][(i/4)%8];
        if(p==='arp'&&i%4===0)b.guitar[i]=['B','3','2','1','B','3','2','1'][(i/4)%8];
      }
    });
  }
  function drumPreset(p){mutate(()=>{const b=whole(),len=current.beats*8;
    for(const [k] of DRUMS)b.drums[k]=Array(len).fill(0);
    if(p==='empty')return;
    for(let i=0;i<len;i+=p==='fast'?2:4)b.drums.h[i]=i%8===0?2:1;
    for(let i=0;i<current.beats;i++){if(p==='drive'||i%2===0)b.drums.k[i*8]=1;if(i%2===1)b.drums.s[i*8]=2;}
    if(p==='rock'&&len>=24)b.drums.k[20]=1;
  });}
  const removed=[];
  function removeProject(){
    if(!confirm('Удалить проект «'+current.title+'»? Его можно восстановить до перезагрузки страницы.'))return;
    const index=projects.indexOf(current);
    removed.push({index,project:current});
    projects.splice(index,1);
    if(!projects.length)projects.push(newProject());
    switchProject(projects[Math.min(index,projects.length-1)]);
    if(!storageOK)toast('Не удалось сохранить удаление на устройстве');
  }
  function restoreProject(){
    const entry=removed.pop();if(!entry)return;
    projects.splice(entry.index,0,entry.project);switchProject(entry.project);
  }
  function transferParts(source,track,start,end,beats,withGuitar){
    const ticks=beats*TICKS;
    const position=at=>Math.round(at*beats/source.beats);
    return source.bars.slice(start,end).map(b=>{
      const original=part(b,track),chords=copy(original.chords);
      let prev=-1;
      for(const x of chords){
        x.at=position(x.at);
        if(x.at<=prev||x.at>=ticks)throw Error('Смены аккордов не помещаются в новый размер. Выберите такой же размер такта, как в исходном проекте.');
        prev=x.at;
      }
      if(!withGuitar)return {chords};
      const guitar=Array(ticks).fill('-');
      original.guitar.forEach((value,i)=>{
        if(value==='-')return;
        const at=position(i);
        if(at>=ticks||guitar[at]!=='-')throw Error('Ноты или удары не помещаются в новый размер. Выберите такой же размер такта, как в исходном проекте.');
        guitar[at]=value;
      });
      return {chords,guitar};
    });
  }
  function appendSilentBar(rhythm){
    const b=defaultBar(current.beats,null);
    b.parts=current.tracks.slice(1).map(()=>({guitar:Array(current.beats*TICKS).fill('-'),chords:[{at:0,c:null}]}));
    b.guitar.fill('-');part(b).guitar=copy(rhythm);
    for(const row of Object.values(b.drums))row.fill(0);
    current.bars.push(b);
  }
  function showTransfer(){
    const dialog=$s('#st-transfer'),source=$s('#cp-source'),track=$s('#cp-track');
    const first=$s('#cp-first'),last=$s('#cp-last'),dest=$s('#cp-dest'),withGuitar=$s('#cp-guitar'),apply=$s('[data-act=applycopy]');
    source.innerHTML=projects.map((p,i)=>p===current?'':option(i,(i+1)+' · '+p.title+' · '+p.bars.length+' т.',-1)).join('');
    if(!source.options.length){toast('Для переноса нужны два проекта. Создайте новый проект и откройте перенос в нём.');return;}
    dest.max=current.bars.length+1;dest.value=dest.max;
    withGuitar.checked=false;
    const calculate=()=>{
      const p=projects[+source.value],n=+last.value- +first.value+1,at=+dest.value-1;
      let info='';apply.disabled=true;
      if(![first,last,dest].every(x=>x.value&&x.validity.valid)||n<1)info='Проверьте номера тактов и порядок границ.';
      else if(at+n>MAX)info='В проекте может быть не более 256 тактов.';
      else{
        const replace=Math.min(current.bars.length-at,n);
        info='Гитара '+(lane+1)+' · такты '+(at+1)+'–'+(at+n)+'. Заменить тактов: '+replace+'. Добавить: '+(n-replace)+'.';
        if(withGuitar.checked&&replace)info+=' Гитарная партия в этих тактах будет заменена.';
        if(p.beats!==current.beats)info+=' '+(withGuitar.checked?'Позиции аккордов и нот':'Смены аккордов')+' будут пересчитаны из '+p.beats+'/4 в '+current.beats+'/4.';
        apply.disabled=false;
      }
      $s('#cp-info').textContent=info;
    };
    source.onchange=()=>{
      const p=projects[+source.value];
      track.innerHTML=p.tracks.map((t,i)=>option(i,'Гитара '+(i+1)+' · '+SOUNDS[t.tone].name,0)).join('');
      first.max=last.max=last.value=p.bars.length;first.value=1;calculate();
    };
    for(const input of [first,last,dest,withGuitar])input.oninput=calculate;
    source.onchange();
    apply.onclick=()=>{
      calculate();if(apply.disabled)return;
      const p=projects[+source.value],at=+dest.value-1;
      let seq;
      try{seq=transferParts(p,+track.value,+first.value-1,+last.value,current.beats,withGuitar.checked);}
      catch(err){$s('#cp-info').textContent=err.message;return;}
      dialog.close();
      mutate(()=>{
        const rhythm=copy(bar().guitar);
        seq.forEach(({chords,guitar},i)=>{
          if(!current.bars[at+i]){
            appendSilentBar(rhythm);
          }
          const target=part(current.bars[at+i]);
          target.chords=chords;
          if(guitar)target.guitar=guitar;
        });
        selected=at;picked=0;
      });
      toast(withGuitar.checked?'Аккорды и гитарная партия скопированы.':'Аккорды скопированы.');
    };
    dialog.showModal();
  }
  function switchProject(p){resetMarks();stop(true);current=p;lane=selected=picked=0;undo=[];redo=[];ensureResolution();persist();render();}
  function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  const filename=()=>current.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim()||'song';
  function option(v,txt,sel){return `<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(txt)}</option>`;}
  const btn=(action,txt,extra='')=>`<button type="button" class="st-btn ${extra}" data-act="${action}">${txt}</button>`;
  const countLabel=t=>t%8===0?String(1+Math.floor(t/8)):t%8===4?'&':t%8===2?'e':t%8===6?'a':'·';
  // Section markers live on the first bar. Pages are only a navigation aid.
  function sections(p){
    const groups=[];
    p.bars.forEach((b,i)=>{
      if(!i||b.section)groups.push({start:i,name:b.section||'Без названия'});
      groups.at(-1).end=i+1;
    });
    return groups;
  }
  function sectionOptions(groups,start){
    return groups.map(g=>option(g.start,g.name+' · '+(g.start+1)+'–'+g.end,start)).join('');
  }
  function highlightTab(el,tick){
    const cols=el.querySelectorAll('[data-gt]');
    cols.forEach((col,i)=>{
      const on=tick>=+col.dataset.gt&&(!cols[i+1]||tick<+cols[i+1].dataset.gt);
      if(on&&!col.classList.contains('gt-on')){
        const wrap=col.closest('.gt-wrap');
        if(wrap.scrollWidth>wrap.clientWidth)wrap.scrollLeft=col.offsetLeft-wrap.clientWidth/2;
      }
      col.classList.toggle('gt-on',on);
    });
  }
  function tabHTML(p,index,track){
    const b=part(p.bars[index],track),stride=[4,2,1].find(n=>b.guitar.every((v,i)=>v==='-'||!(i%n)));
    const columns=b.guitar.flatMap((v,i)=>{
      if(i%stride)return [];
      const notes=Array(6).fill('');
      for(const {s,m} of guitarNotes(atChord(b,i),v))notes[5-s]=v==='x'?'×':m-OPEN_MIDI[s];
      const arrow=({D:'↓',U:'↑',d:'⇣',u:'⇡',x:'×'})[v];
      return ['<span class="gt-col'+(i%8?'':' beat')+'" data-gt="'+i+'"><b>'+(arrow||countLabel(i))+'</b>'+
        notes.map(f=>'<i><em>'+f+'</em></i>').join('')+'</span>'];
    });
    return '<div class="gt-wrap"><div class="gt-staff"><span class="gt-col gt-keys"><b>№</b>'+
      ['e','B','G','D','A','E'].map(n=>'<i>'+n+'</i>').join('')+'</span>'+columns.join('')+'</div></div>';
  }
  let lyricsOpen=false;
  function lyricSummary(b){
    const text=(b.lyrics||[]).map(x=>x.text).join(' ');
    return text?text.slice(0,90)+(text.length>90?'…':''):'Добавить текст';
  }
  function lyricsHTML(){
    const b=whole(),entries=cleanLyrics(b.lyrics,current.beats*TICKS),byTick=new Map(entries.map(x=>[x.at,x.text]));
    const ticks=[...new Set([...b.chords.map(x=>x.at),...byTick.keys(),picked])].sort((a,b)=>a-b);
    return `<details class="st-lyrics" ${lyricsOpen?'open':''}><summary><strong>Текст · такт ${selected+1}</strong><span id="st-lyric-summary">${esc(lyricSummary(b))}</span></summary>
      <p class="st-small">Введите слова под нужным аккордом. Чтобы добавить текст на другую долю, выберите позицию в строке «Аккорд» ритмической сетки. Текст общий для всех гитар.</p>
      <div class="st-lyric-fields">${ticks.map(at=>`<label class="st-lyric-field"><span>${esc(label(atChord(b,at)))} <small>· ${(1+at/TICKS).toFixed(3).replace(/\.?0+$/,'')}</small></span><input type="text" data-lyric="${at}" maxlength="2000" value="${esc(byTick.get(at)||'')}" placeholder="Слова…" aria-label="Текст с доли ${1+at/TICKS}"></label>`).join('')}</div>
      </details>`;
  }
  function saveLyric(el){
    const b=whole(),at=+el.dataset.lyric,text=el.value.trim();
    const before=(b.lyrics||[]).find(x=>x.at===at)?.text||'';
    if(before===text)return;
    undo.push(copy(current));if(undo.length>40)undo.shift();redo=[];
    const next=cleanLyrics([...(b.lyrics||[]).filter(x=>x.at!==at),{at,text}],current.beats*TICKS);
    if(next.length)b.lyrics=next;else delete b.lyrics;
    $s('#st-lyric-summary').textContent=lyricSummary(b);
    $s('[data-act=undo]').disabled=false;$s('[data-act=redo]').disabled=true;
    persist();
  }
  function timelineHTML(){
    const groups=sections(current),g=groups.find(x=>selected<x.end);
    const start=g.start+8*Math.floor((selected-g.start)/8),end=Math.min(start+8,g.end);
    const prev=start>g.start?start-8:start-1;
    return `<div class="st-map" aria-label="Части песни">${groups.map(x=>`<button data-jump="${x.start}" aria-pressed="${x===g}" title="${esc(x.name)}"><strong>${esc(x.name)}</strong><small>${x.start+1}–${x.end}</small></button>`).join('')}</div>
      <div class="st-row st-nav">
        <select id="st-section" aria-label="Часть песни">${sectionOptions(groups,g.start)}</select>
        <button class="st-btn" data-jump="${prev}" aria-label="Предыдущие такты" ${start?'':'disabled'}>‹</button>
        <b>${start+1}–${end}</b>
        <button class="st-btn" data-jump="${end}" aria-label="Следующие такты" ${end===current.bars.length?'disabled':''}>›</button>
        <button id="st-live" class="st-btn" hidden></button>
        <label>Такт <input id="st-go" type="number" min="1" max="${current.bars.length}" value="${selected+1}"></label>
        ${btn('rename','Переименовать')}${selected!==g.start?btn('split','＋ Часть отсюда'):''}${g.start?btn('merge','Объединить с предыдущей'):''}
      </div>
      <div class="st-row st-clip"><span class="st-selection" role="status"></span>
        <button class="st-btn" data-act="copychords">Копировать <kbd>Ctrl C</kbd></button>
        <button class="st-btn" data-act="pastechords" title="Заменить аккорды с выбранной позиции">Вставить <kbd>Ctrl V</kbd></button>
        <button class="st-btn" data-act="unmark">Снять выделение</button>
      </div>
      <div class="st-bars">`+current.bars.slice(start,end).map((main,k)=>{const b=part(main),i=start+k;
      const segments=b.chords.map((x,j)=>`<span data-slot="${j}" style="flex:${(b.chords[j+1]?.at??current.beats*8)-x.at}" title="${esc(label(x.c))}">${esc(label(x.c))}</span>`).join('');
      return `<button class="st-bar ${i===selected?'selected':''}" data-bar="${i}" aria-pressed="${i===selected}" aria-label="Такт ${i+1}: ${esc(b.chords.map(x=>label(x.c)).join(', '))}"><span class="st-bar-top"><b>Такт ${i+1}</b><span>${b.tone?SOUNDS[b.tone].name.split(' · ').pop():b.chords.length+' акк.'}</span></span><span class="st-bar-segments">${segments}</span><span class="st-bar-rhythm" aria-hidden="true">${b.guitar.map((v,j)=>j%2===0||v!=='-'?`<i class="${v!=='-'?'hit':''}"></i>`:'').join('')}</span></button>`;
    }).join('')+`</div><div class="st-row st-nav">
      ${btn('add','＋ Такт после '+(selected+1))}
      <select id="st-tab-lane" aria-label="Гитара для табов">${current.tracks.map((tr,i)=>option(i,'Гитара '+(i+1)+' · '+SOUNDS[toneAt(current,whole(),i)].name,lane)).join('')}</select>
      <b>Табы · такт ${selected+1}</b></div>${tabHTML(current,selected,lane)}${lyricsHTML()}`;
  }
  function paletteHTML(){
    const list=palette==='all'?NOTES.flatMap((n,i)=>Object.keys(QUAL).map(k=>({c:chord(i,k),degree:''}))).filter(x=>x.c.root===Number($s('#st-chromatic')?.value??current.key)):scaleChords(current.key,current.mode,palette==='sevenths');
    const active=atChord(bar(),picked);
    return list.map(({c,degree})=>{
      const f=frets(c);if(!f)return '';
      return `<button class="st-chord ${active&&active.root===c.root&&active.kind===c.kind?'current':''}" data-chord="${c.root}:${c.kind}" data-name="${esc(c.name)}" title="Поставить ${esc(c.name)} в выбранную позицию"><small>${degree||'Вне / в тональности'}</small><strong>${esc(c.name)}</strong>${diagramSVG(f,48)}</button>`;
    }).join('');
  }
  function cell(t,type,value,kind=''){
    if(type==='drum'&&value<0)value=value<-.8?2:1;
    const title=noteCode(value)?'Струна и лад '+value:type==='chord'?'Выбрать позицию '+countLabel(t):type==='guitar'?'Гитара: '+(TOOLS.find(x=>x[0]===value)?.[2]||'Пауза'):kind+' · '+(value===2?'Акцент':value?'Удар':'Пауза');
    const hit=type==='chord'?value!==undefined:type==='guitar'?value!=='-':!!value;
    const symbol=noteCode(value)?value:type==='chord'?(value===undefined?'·':label(value)):type==='guitar'?(TOOLS.find(x=>x[0]===value)?.[1]||'·'):value===2?'◆':value?'●':'·';
    return `<button class="st-cell ${type==='chord'?'chord-cell':type==='guitar'?'gtr':'drum'} ${hit?'hit':''} ${t%8===0?'beat':''} ${type==='chord'&&t===picked?'picked':''}" data-cell="${type}" data-tick="${t}" ${kind?'data-drum="'+kind+'"':''} title="${esc(title)}" aria-label="${esc(title)}, шаг ${t+1}">${esc(symbol)}</button>`;
  }
  function gridHTML(){
    const b=bar(),ticks=Array.from({length:current.beats*8/step()},(_,i)=>i*step());
    const row=(name,fn)=>`<span class="st-label">${name}</span>`+ticks.map(fn).join('');
    return `<div class="st-seq" style="--steps:${ticks.length}">${row('Счёт',t=>`<span class="st-count ${t%8===0?'beat':''}">${countLabel(t)}</span>`)}${row('Аккорд',t=>cell(t,'chord',b.chords.find(x=>x.at===t)?.c))}${row('Гитара',t=>cell(t,'guitar',b.guitar[t]))}${DRUMS.map(([k,n])=>row(n,t=>cell(t,'drum',whole().drums[k][t],k))).join('')}</div>`;
  }
  let chromatic=0;
  function render(){
    const tr=current.tracks[lane];
    const mapScroll=$s('.st-map')?.scrollLeft||0;
    const gridScroll=$s('.st-scroll')?.scrollLeft||0;
    const b=bar(),c=atChord(b,picked),shape=frets(c),total=clock(current).total;
    const oldLyrics=$s('.st-lyrics');if(oldLyrics)lyricsOpen=oldLyrics.open;
    root.innerHTML=`
      <div class="st-hero"><div><div class="st-kicker">Guitar Studio</div><h2>Студия песен</h2><div class="muted">Соберите гармонию, придумайте ритм и услышите свою идею.</div></div><div class="st-row">${btn('new','＋ Новый проект')}${btn('import','Импорт JSON')}${btn('publish','В раздел «Песни»','primary')}${btn('export','Экспорт JSON')}${btn('wav','↓ WAV')}</div><input type="file" id="st-import" accept=".json,application/json" class="st-file-input"></div>
      <div class="st-course-entry"><div><strong>🎼 Научиться сочинять музыку</strong><div class="st-small">Интерактивный курс для начинающих: от первых аккордов до своей песни.</div></div><div class="st-row">${btn('melody','♫ Мелодии','primary')}${btn('course','Открыть курс →')}</div></div>
      <div class="st-panel">
        <div class="st-fields">
          <label class="st-field st-grow">Название<input id="st-title" type="text" maxlength="100" value="${esc(current.title)}"></label>
          <label class="st-field st-grow">Мои проекты<select id="st-project">${projects.map(p=>option(p.id,p.title,current.id)).join('')}</select></label>
          <label class="st-field">Темп · BPM${current.bars.some(b=>b.stretch)?' (базовый)':''}<input id="st-bpm" type="number" min="30" max="260" value="${current.bpm}"></label>
          <label class="st-field">Размер<select id="st-meter">${[1,2,3,4,5,6,7,8,9,10,11,12].map(v=>option(v,v+'/4',current.beats)).join('')}</select></label>
          ${btn('save','Сохранить','primary')}
          ${btn('copyfrom','Аккорды из проекта…')}${btn('removeproject','Удалить проект','danger')}
          ${removed.length?btn('restoreproject','↶ Восстановить проект'):''}
          <dialog id="st-transfer" class="st-panel" aria-labelledby="cp-heading">
            <h3 id="cp-heading">Скопировать аккорды</h3>
            <label class="st-field">Из проекта<select id="cp-source"></select></label>
            <label class="st-field">Партия<select id="cp-track"></select></label>
            <div class="st-row"><label class="st-field">С такта<input type="number" min="1" id="cp-first"></label>
              <label class="st-field">По такт включительно<input type="number" min="1" id="cp-last"></label></div>
            <label class="st-field">В «${esc(current.title)}» с такта<input type="number" min="1" id="cp-dest"></label>
            <strong id="cp-info" aria-live="polite"></strong>
            <label><input type="checkbox" id="cp-guitar"> Копировать гитарную партию (ноты, удары и паузы)</label>
            <p class="st-help">С галочкой каждый такт получает гитарную партию из исходного проекта. Без галочки существующие такты сохраняют свой ритм, а новые берут его из выбранного такта текущего проекта.</p>
            <div class="st-row">${btn('applycopy','Скопировать','primary')}${btn('cancelcopy','Отмена')}</div>
          </dialog>
        </div>
        <div class="st-transport"><button class="st-btn primary st-play" data-act="play" id="st-play">${transport.running?'Ⅱ Пауза':'▶ Играть'}</button>${btn('stop','■ Стоп')}${btn('from','▶ С такта')}${btn('loop','↻ Цикл',looping?'selected':'')}${btn('undo','↶ Отмена')}${btn('redo','↷ Повтор')}<span class="st-time" id="st-time">0:00 / ${fmtTime(total)}</span><span class="st-save-status" id="st-status">${storageOK?'● Сохранено на устройстве':'Ошибка сохранения'}</span></div>
        <div class="st-progress" role="progressbar" aria-label="Позиция воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="st-progress"></i></div>
      </div>
      <div class="st-panel st-timeline"><div class="st-head"><div><h3>1 · Таймлайн</h3><div class="st-small">${current.bars.length} такт(ов) · ${fmtTime(total)} · Тяните рамку с края карточки. Ctrl + клик добавляет, Shift + клик выделяет диапазон.</div></div><div class="st-row">${btn('duplicate','Дублировать')}${btn('left','←')}${btn('right','→')}${btn('delete','Удалить такт','danger')}</div></div>${timelineHTML()}</div>
      <div class="st-grid-layout">
        <div class="st-stack">
          <div class="st-panel"><div class="st-head"><div><h3>2 · Гармония</h3><div class="st-small">Аккорды по ступеням тональности</div></div></div>
            <div class="st-fields"><label class="st-field">Тоника<select id="st-key">${NOTES.map((n,i)=>option(i,n,current.key)).join('')}</select></label><label class="st-field st-grow">Лад<select id="st-mode">${Object.entries(MODES).map(([k,v])=>option(k,v,current.mode)).join('')}</select></label></div>
            <div class="st-tools">${[['triads','Трезвучия'],['sevenths','Септаккорды'],['all','Все аккорды']].map(([v,n])=>`<button class="st-btn ${palette===v?'selected':''}" data-palette="${v}">${n}</button>`).join('')}</div>
            ${palette==='all'?`<label class="st-field">Основной тон<select id="st-chromatic">${NOTES.map((n,i)=>option(i,n,chromatic)).join('')}</select></label>`:''}
            <div class="st-chords" id="st-chords"></div>
            <div class="st-detail">${shape?diagramSVG(shape,66,{strings:true}):''}<div><span class="st-small">Такт ${selected+1} · доля ${(1+picked/8).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')}</span><br><strong>${esc(label(c))}</strong><div class="st-row">${btn('preview','▷ Слушать')}${btn('appendchord','+ Такт с ним')}</div></div></div>
            <div class="st-tools">${btn('rest','Пауза (N.C.)')}${btn('removechord','Убрать смену')}</div>
            <p class="st-help">Выберите позицию в строке «Аккорд», затем нажмите карточку аккорда. Он будет звучать до следующей смены или конца такта.</p>
          </div>
          <div class="st-panel"><h3>4 · Звук и микшер</h3><label class="st-field" style="margin-top:10px">Основной звук · гитара ${lane+1}<select id="st-tone">${Object.entries(SOUNDS).map(([k,v])=>option(k,v.name,tr.tone)).join('')}</select></label><label class="st-field">Звон струн при повторах <output id="ringValue">${current.ring}%</output><input type="range" min="0" max="100" step="1" id="st-ring" value="${current.ring}"></label>
          <p class="st-small" id="st-sample-status" role="status"></p><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-soft-repeat" ${current.softRepeat?'checked':''}> Мягкий повтор быстрых ударов</label><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-live-feel" ${current.liveFeel?'checked':''}> Живой бой и вариации атаки</label><div class="st-mixer">${[['guitar','Все гитары'],['drums','Ударные'],['bass','Авто-бас']].map(([k,n])=>`<div class="st-mix-row"><label><input type="checkbox" data-enabled="${k}" ${current.enabled[k]?'checked':''}>${n}</label><input type="range" min="0" max="100" value="${current.vol[k]}" data-volume="${k}" aria-label="Громкость: ${n}"><span>${current.vol[k]}%</span></div>`).join('')}</div><p class="st-help">По умолчанию бас следует первой гитаре. В каждом такте можно задать ноту или паузу. Гитара звучит на основе записей реальных струн. Если запись недоступна, включается синтезатор.</p></div>
        </div>
        <div class="st-panel"><div class="st-head"><div><h3>3 · Партии такта ${selected+1}</h3><div class="st-small">Бой, перебор и ударные на одной сетке</div></div><label class="st-field">Сетка<select id="st-resolution">${[4,8,16,32].map(n=>option(n,'1/'+n,resolution)).join('')}</select></label></div>
          <div class="st-tools">${current.tracks.map((x,i)=>'<button class="st-btn '+(i===lane?'selected':'')+'" data-lane="'+i+'">Гитара '+(i+1)+(x.on?'':' · выкл')+'</button>').join('')}
            ${current.tracks.length<4?btn('layer','＋ Гитара'):''}${lane?btn('drop','Удалить дорожку'):''}</div>
          <div class="st-fields">
            <label class="st-field st-grow">Звук в такте ${selected+1}<select id="barTone">${option('','Основной · '+SOUNDS[tr.tone].name,b.tone||'')}${Object.entries(SOUNDS).map(([k,v])=>option(k,v.name,b.tone)).join('')}</select></label>
            <label class="st-field">Уровень, %<input type="number" id="level" min="0" max="100" value="${tr.level}"></label>
            <label class="st-field" title="100% = обычный уровень дорожки">Уровень в такте, %<input type="number" id="barMixGain" min="0" max="300" step="5" value="${Math.round((b.mixGain??1)*100)}"></label>
            <label class="st-field">Панорама −100…100<input type="number" id="pan" min="-100" max="100" value="${tr.pan}"></label>
            <label><input type="checkbox" id="audible" ${tr.on?'checked':''}> Слышно</label>
          </div>
          <p class="st-help">У каждой гитары свои аккорды, ритм и звук. Барабаны общие. Для мелодии выберите номер струны и лад. Запись 3:7 означает седьмой лад третьей струны.</p>
          <label class="st-field">Бас-гитара<select id="bassStyle">${option('finger','Пальцами',bassStyle(current))}${option('pick','Медиатором',bassStyle(current))}</select></label>
          <label class="st-field">Бас в этом такте<select id="bassNote">${option('','По аккордам',whole().bassNote??'')}${option(-1,'Пауза',whole().bassNote)}${NOTES.map((n,i)=>option(i,n,whole().bassNote)).join('')}</select></label>
          <label class="st-field st-grow">Своя партия баса <input id="bassLine" placeholder="Авто · по аккордам" value="${esc(bassLineText(whole()))}" title="Позиция:нота:длительность:акцент. 1:A2:4:1 5:C3:4:0.8. Позиции от 1, четверть = 8 клеток. Пусто = авто."></label>
          <label class="st-field">Лад для одиночных нот<select id="fret">${option('','По аккорду',fret)}${Array.from({length:25},(_,i)=>option(i,i,fret)).join('')}</select></label>
          <div class="st-small">Инструмент рисования гитары</div><div class="st-tools">${TOOLS.map(([v,n,t])=>`<button class="st-btn st-tool ${tool===v?'selected':''}" data-tool="${v}" title="${esc(t)}" aria-label="${esc(t)}" aria-pressed="${tool===v}">${n}</button>`).join('')}</div>
          <div class="st-scroll" tabindex="0" aria-label="Ритмическая сетка">${gridHTML()}</div>
          <p class="st-help">Гитара: выберите стрелку или номер струны (1 — самая тонкая, Б — самая низкая звучащая). Нажмите клетку для добавления/удаления. Ударные: · пауза → ● удар → ◆ акцент → ·. ⇣ и ⇡ — акцентированные удары.</p>
          <div class="st-fields" style="margin-top:14px"><label class="st-field st-grow">Шаблон гитары<select id="st-gpreset">${[['','Выберите шаблон'],['quarter','Четверти ↓'],['eighth','Восьмые ↓↑'],['sixteenth','Шестнадцатые ↓↑'],['folk','Бой с паузами'],['arp','Перебор Б–3–2–1'],['empty','Очистить гитару']].map(([v,n])=>option(v,n,'')).join('')}</select></label><label class="st-field st-grow">Шаблон барабанов<select id="st-dpreset">${[['','Выберите шаблон'],['rock','Рок'],['fast','Хэт шестнадцатыми'],['drive','Бочка на каждую долю'],['simple','Простой'],['empty','Очистить ударные']].map(([v,n])=>option(v,n,'')).join('')}</select></label></div>
          <div class="st-tools">${btn('applyrhythm','Ритм на все такты')}${btn('clear','Очистить ритм')}</div>
          <p class="st-help">Каждый такт может иметь свой рисунок. При уменьшении сетки занятые промежуточные позиции не удаляются; редактор сохранит необходимую детализацию.</p>
        </div>
      </div>`;
    $s('#st-chords').innerHTML=paletteHTML();
    const map=$s('.st-map'),active=map.querySelector('[aria-pressed=true]');
    paintMarks();
    map.scrollLeft=mapScroll;
    if(active.offsetLeft<map.scrollLeft||active.offsetLeft+active.offsetWidth>map.scrollLeft+map.clientWidth)
      map.scrollLeft=active.offsetLeft-(map.clientWidth-active.offsetWidth)/2;
    $s('.st-scroll').scrollLeft=gridScroll;
    $s('[data-act=undo]').disabled=!undo.length;$s('[data-act=redo]').disabled=!redo.length;
    $s('[data-act=left]').disabled=selected===0;$s('[data-act=right]').disabled=selected===current.bars.length-1;
    $s('[data-act=delete]').disabled=current.bars.length===1;
    $s('[data-act=preview]').disabled=!c;$s('[data-act=appendchord]').disabled=!c||current.bars.length>=MAX;
    $s('[data-act=duplicate]').disabled=current.bars.length>=MAX;
    $s('[data-act=add]').disabled=current.bars.length>=MAX;
    updateTransport();
  }
  function guitarNotes(c,action){
    if(noteCode(action)){const [num,f]=action.split(':').map(Number),s=6-num;return [{s,m:OPEN_MIDI[s]+f,art:'normal'}];}
    const shape=frets(c);if(!shape||action==='-')return [];
    const f=shape.f,used=f.flatMap((v,i)=>v<0?[]:[i]);
    if(/[DUdux]/.test(action)){
      const order=/[Uu]/.test(action)?[...used].reverse():used;
      const art=/[du]/.test(action)?'accent':'strum';
      return order.map(s=>({s,m:OPEN_MIDI[s]+f[s],art}));
    }
    const s=action==='B'?used[0]:6-Number(action);
    return f[s]>=0?[{s,m:OPEN_MIDI[s]+f[s],art:'normal'}]:[];
  }
  async function prepareGuitar(ac,p,previewChord){
    const bank=window.GuitarSamples;if(!bank)return null;
    const drums=!previewChord&&p.enabled.drums,bass=!previewChord&&p.enabled.bass&&bassStyle(p);
    const recordings=bank.rhythm?.(ac,drums,bass);
    const planned=[];
    function request(c,a,tone){
      for(const q of guitarNotes(c,a)){
        planned.push({...q,tone});
        if(p.liveFeel&&q.art==='normal'&&bank.family(tone)==='electric')planned.push({...q,tone,art:'alternate'});
        if(p.liveFeel&&q.art==='strum'&&tone==='acoustic')planned.push({...q,tone,art:'accent'});
      }
    }
    if(previewChord)request(previewChord,'D',p.tone);
    else if(p.enabled.guitar)for(const b of p.bars)for(let l=0;l<(p.tracks?.length||1);l++){
      const a=part(b,l);for(let i=0;i<a.guitar.length;i++)if(a.guitar[i]!=='-')request(atChord(a,i),a.guitar[i],toneAt(p,b,l));
    }
    const [map,rhythm]=await Promise.all([bank.prepare(ac,planned),recordings]);
    map.rhythm=rhythm||{};
    map.status=[drums&&(map.rhythm.k?'Акустические барабаны':'Барабаны · синтез'),
      bass&&(map.rhythm[bass]?'Бас · '+(bass==='pick'?'медиатор':'пальцы'):'Бас · синтез')].filter(Boolean).join(' · ');
    return map;
  }
  function bassStyle(p){return p.bassStyle==='pick'?'pick':'finger';}
  function reportGuitar(samples){
    const e=$s('#st-sample-status');if(!e||!samples)return;
    const n=samples.size,total=samples.requested;
    e.textContent=[total?`Записи струн · ${n} из ${total}`:'',n<total?'Часть нот синтезирована':'',samples.status].filter(Boolean).join(' · ');
  }
  // Procedural voices remain available if a local recording cannot be decoded.
  const kits=new WeakMap();
  function makeKit(ac,dest,track,recordings){
    if(!kits.has(ac))kits.set(ac,new Map());
    const bank=kits.get(ac),count={};let hat;
    function take(k,n){
      const id=k+n;if(bank.has(id))return bank.get(id);
      const sr=ac.sampleRate,len=({k:.5,s:.52,h:.145,o:.66,c:2.1,t:.69,T:.85,tb:.22})[k]||.25;
      const b=ac.createBuffer(1,Math.ceil(sr*len),sr),a=b.getChannelData(0);
      const f=({k:60,s:188,t:126,T:94})[k]*(.99+n*.007),tau=2*Math.PI;
      const modes=[3170,4291,5187,5573,6381,7894,9051,10534].map(x=>tau*x*(.99+.02*Math.random()));
      let low=0,mid=0,slow=0;
      for(let i=0;i<a.length;i++){
        const t=i/sr,r=Math.random()*2-1;
        low+=.56*(r-low);mid+=.19*(r-mid);slow+=.04*(r-slow);
        let y;
        if(f){
          const kick=k==='k',sn=k==='s';
          const p=tau*(f*t+(kick?1.55:.64)*(1-Math.exp(-t/.017)));
          y=(Math.sin(p)+.31*Math.sin(p*1.59)*Math.exp(-t*28)+.17*Math.sin(p*2.24)*Math.exp(-t*38))*(kick?.76:sn?.31:.55)*Math.exp(-t*(kick?12:sn?23:8));
          y+=(low-slow)*.52*Math.exp(-180*t);
          if(!kick){
            // Shell and the second head keep ringing after the stick has left.
            y+=.15*Math.sin(tau*f*1.98*t)*Math.exp(-t*(sn?19:10));
            y+=.10*Math.sin(tau*f*2.67*t)*Math.exp(-t*26);
          }
          if(sn)y+=((r-mid)*.47+(low-slow)*.38)*(1-Math.exp(-t*750))*Math.exp(-16*t);
        }else{
          let metal=0;for(const m of modes)metal+=Math.sin(t*m);
          y=((r-low)*.57+(low-mid)*.19+metal*.023)*(k==='c'?1.1:.73)*(.62*Math.exp(-t*5/len)+.38*Math.exp(-t*92));
        }
        a[i]=y*Math.min(1,t*1200,(len-t)*32);
        // Roll off the white noise above the cymbal modes.
        if(i>0)a[i]=a[i]*.80+a[i-1]*.20;
      }
      for(const ms of [13,23,37,53]){const d=Math.round(sr*ms/1000);for(let i=d;i<a.length;i++)a[i]+=.087*a[i-d];}
      bank.set(id,b);return b;
    }
    return (k,t,v=1)=>{
      if(k!=='k')t+=.001+Math.random()*.003;
      const takes=(recordings||window.GuitarSamples?.kit?.())?.[k];
      const layered=takes&&['k','s','h','t','T'].includes(k);
      const size=takes?(layered?takes.length/2:takes.length):4;
      const strong=layered&&v>=(k==='h'?.8:.84),id=k+(strong?'+':'-');
      const n=count[id]=((count[id]??-1)+1)%size;
      const src=ac.createBufferSource(),g=ac.createGain();
      src.buffer=takes?takes[n+(strong?size:0)]:take(k,n);
      src.playbackRate.value=takes ? .997+Math.random()*.006 : .992+Math.random()*.016;
      const level=takes?({k:1.65,s:1.30,h:.99,o:.91,t:1.19,T:1.19,c:.57,tb:.43})[k]:1;
      g.gain.value=level*v*(.96+.08*Math.random())*(k==='h'&&n%2?.83:1);
      if(k==='h'||k==='o'){
        if(hat)hat.gain.setTargetAtTime(0,t,k==='h'?.012:.035);
        hat=g;
      }
      src.connect(g);
      const pan=ac.createStereoPanner();
      pan.pan.value=({h:-.32,o:-.32,t:-.45,T:.58,c:n%2?.62:-.62,tb:.35})[k]||0;
      g.connect(pan);pan.connect(dest);
      track(src,t,t+src.buffer.duration*1.03);
    };
  }

  function engine(context,project,destination=context.destination,samples=null){
    const ac=context,master=ac.createGain(),compressor=ac.createDynamicsCompressor();master.gain.value=.75;compressor.threshold.value=-15;compressor.ratio.value=5;master.connect(compressor);compressor.connect(destination);
    const buses={};for(const k in project.vol){const g=ac.createGain();g.gain.value=project.enabled[k]?project.vol[k]/100:0;g.connect(master);buses[k]=g;}
    let ring=project.ring??75;
    const sources=new Set(),chains=new Map(),states=(project.tracks||[trackInfo(project.tone)]).map(tr=>{
      const pan=ac.createStereoPanner(),gain=ac.createGain();pan.pan.value=tr.pan/100;gain.gain.value=tr.on?tr.level/85:0;
      gain.connect(pan);pan.connect(buses.guitar);gain.mixLevel=gain.gain.value;
      return {gain,baseGain:gain.gain.value,mixGain:1,voice:Array(6).fill(null),last:null,count:0};
    });
    let impulse,hall;
    function chain(key,dest){
    const tone=SOUNDS[key],filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=tone.cut;filter.Q.value=.65;
    let input=filter;
    if(tone.drive){const sh=ac.createWaveShaper(),curve=new Float32Array(2048),norm=Math.tanh(tone.drive);for(let i=0;i<curve.length;i++)curve[i]=Math.tanh((2*i/(curve.length-1)-1)*tone.drive)/norm;sh.curve=curve;sh.oversample='2x';sh.connect(filter);input=sh;}
    const colour=ac.createBiquadFilter();colour.type='highshelf';
    colour.frequency.value=tone.space?2700:1450;
    colour.gain.value=key==='muted'?0:tone.space?4.6:key==='acoustic'?1.1:2.2;
    filter.connect(colour);
    if(tone.space){
      const body=ac.createBiquadFilter(),edge=ac.createBiquadFilter();
      body.type=edge.type='peaking';body.frequency.value=790;body.Q.value=1.35;
      body.gain.value=key==='boost'?2.4:5.5;
      edge.frequency.value=1750;edge.Q.value=1.5;edge.gain.value=-2;
      colour.connect(body);body.connect(edge);edge.connect(dest);
    }else colour.connect(dest);
    if(tone.space){
      const delay=ac.createDelay(.05),lfo=ac.createOscillator(),depth=ac.createGain(),mix=ac.createGain();
      lfo.frequency.value=.79;depth.gain.value=.0012;delay.delayTime.value=.019;mix.gain.value=.30;
      lfo.connect(depth);depth.connect(delay.delayTime);filter.connect(delay);delay.connect(mix);mix.connect(dest);lfo.start();sources.add(lfo);
      if(!impulse){
        impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*2.35),ac.sampleRate);
        for(let c=0;c<2;c++){const a=impulse.getChannelData(c);let z=0;
          for(let i=0;i<a.length;i++){const t=i/ac.sampleRate;z=.68*z+.32*(Math.random()*2-1);a[i]=t<.026?0:z*Math.exp(-3.1*t);}}
      }
      if(!hall){
        hall=ac.createConvolver();const wet=ac.createGain();hall.buffer=impulse;wet.gain.value=.37;
        hall.connect(wet);wet.connect(buses.guitar);
      }
      if(!dest.hallSend){const send=ac.createGain();send.gain.value=(dest.mixLevel??dest.gain.value)*.93;filter.connect(send);send.connect(hall);dest.hallSend=send;}else filter.connect(dest.hallSend);
    }
    return input;
    }
    let tone,key,input,voice;
    const cache=new Map();
    const track=(s,t,end,offset=0)=>{sources.add(s);s.onended=()=>sources.delete(s);if(s.buffer)s.start(t,offset);else s.start(t);s.stop(end);};
    function pluckBuffer(m){
      const id=key+":"+m;if(cache.has(id))return cache.get(id);
      const sr=ac.sampleRate,n=Math.max(2,Math.round(sr/(440*2**((m-69)/12))-.5)),len=Math.ceil(sr*3),b=ac.createBuffer(1,len,sr),out=b.getChannelData(0),ring=new Float32Array(n);
      for(let i=0;i<n;i++)ring[i]=Math.random()*2-1;
      let j=0;const damp=tone.bright?.998:.9965;
      for(let i=0;i<len;i++){const a=ring[j],next=(j+1)%n;ring[j]=(a+ring[next])*.5*damp;out[i]=a;j=next;}
      cache.set(id,b);return b;
    }
    function note(s,m,t,v,short=false,art='normal',sampleArt=art){
      const src=ac.createBufferSource(),g=ac.createGain();
      const recorded=window.GuitarSamples?.sample(key,s,m,sampleArt,samples);
      let dur=short?.07:key==='muted'?.15:tone.decay;
      const old=voice[s],elapsed=old?t-old.at:Infinity;
      const repeat=old?.m===m&&elapsed>0&&elapsed<.36&&!old.short&&!short&&key!=='muted';
      const soft=repeat&&art!=='accent'&&project.softRepeat;
      // Preserve a bounded bed of ringing strings. A normal stroke renews
      // the excitation without cutting the preceding recording at its peak.
      const tails=(old?.tails||[]).filter(x=>x.end>t);
      if(old){
        if(repeat){
          const resonance=Math.min(.135,Math.max(.085,elapsed*.86));
          const decay=.019+(resonance-.019)*ring/75;
          release(old,t,decay);
          old.tails=null;tails.push(old);
          while(tails.length>3)release(tails.shift(),t,.014);
        }else{
          for(const tail of tails)release(tail,t,.008);
          tails.length=0;release(old,t,.008);
        }
      }
      src.detune.value=(Math.random()-.5)*(project.liveFeel?5:2);
      if(key==='swell')src.detune.value+=36;
      if(recorded){
        src.buffer=recorded.buffer;src.playbackRate.value=recorded.rate;
        // Natural decay from the recording; fade out only at the end or on a muted attack.
        if(!short&&key!=='muted')dur=Math.min(3.8,src.buffer.duration/recorded.rate);
        const amp=v*1.22*(.975+Math.random()*.05)*(soft?.94:1)*(key==='harmonic'?.105:key==='swell'?.76:1);
        const swelling=key==='swell'||key==='harmonic';
        const attack=Math.min(dur*.25,swelling ? .19 : soft ? .004 : repeat ? .0018 : .0012);
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+attack);
        const fade=Math.min(.075,dur*.65);
        g.gain.setValueAtTime(amp,t+Math.max(.002,attack,dur-fade));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      }else{
        src.buffer=pluckBuffer(m);const hz=440*2**((m-69)/12);
        src.playbackRate.value=hz*(Math.max(2,Math.round(ac.sampleRate/hz-.5))+.5)/ac.sampleRate;
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      }
      src.connect(g);
      g.connect(input);
      // Keep the attack. Vary only the tiny lead-in retained by the sample bank.
      const skip=0;
      track(src,t,t+dur+.02,skip);voice[s]={g,m,at:t,src,end:t+dur,tails,short};
      // Model the amplifier sustaining a string's second partial. The
      // feedback shares the voice release, so a new note can choke it.
      if(key==='harmonic'&&!short){
        const ring=ac.createOscillator(),level=ac.createGain();
        const hz=880*2**((m-69)/12);
        ring.frequency.setValueAtTime(hz,t);ring.frequency.linearRampToValueAtTime(hz*1.004,t+.52);
        level.gain.setValueAtTime(.0001,t);
        level.gain.linearRampToValueAtTime(v*.115,t+.55);
        level.gain.setValueAtTime(v*.115,t+1.24);
        level.gain.exponentialRampToValueAtTime(.0001,t+2.35);
        ring.connect(level);level.connect(input);track(ring,t,t+2.4);
        Object.assign(voice[s],{ring,level});
      }
      if(tone.chorus){const second=ac.createBufferSource(),wet=ac.createGain();voice[s].second=second;second.buffer=src.buffer;second.playbackRate.value=src.playbackRate.value;second.detune.value=8;wet.gain.value=.23;second.connect(wet);wet.connect(g);track(second,t+.012,t+dur+.02);}
    }
    function release(v,t,fade){
      if(v.ring&&t<v.at+2.4){
        v.level.gain.cancelScheduledValues(t);
        v.level.gain.setTargetAtTime(0,t,fade);v.ring.stop(t+fade*6);
      }
      if(v.end<=t)return;
      const a=v.g.gain;
      if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);else a.cancelScheduledValues(t);
      a.setTargetAtTime(0,t,fade);
      v.end=Math.min(v.end,t+fade*5);
      for(const src of [v.src,v.second])if(src)src.stop(v.end+.01);
    }
    function guitar(c,action,t,l=0,sound=project.tone){
      const state=states[l],notes=guitarNotes(c,action);
      if(!notes.length)return;
      key=sound;tone=SOUNDS[key];voice=state.voice;
      const id=l+':'+key;
      if(!chains.has(id))chains.set(id,chain(key,state.gain));
      input=chains.get(id);
      const delta=t-(state.last??-10),fast=delta<.245,up=/[Uu]/.test(action),accent=/[du]/.test(action);
      const strum=/[DUdux]/.test(action),mute=action==='x';
      state.last=t;state.count=fast?state.count+1:0;
      const weak=strum&&!accent&&!mute&&(up||fast&&state.count%2===1);
      const live=project.liveFeel;
      const span=Math.min(up?.026:.038,delta*.315,60/project.bpm/8*.80)*(live?.921+Math.random()*.158:1);
      const amp=(mute?.095:accent?.223:strum?.158:.295)*(weak?(up?.96:.99):1);
      const firm=key==='acoustic'&&live&&strum&&!up&&!mute&&state.count%3!==2;
      notes.forEach(({s,m,art},i)=>{
        const x=i/Math.max(1,notes.length-1);
        const drift=live&&strum&&i>0?(Math.random()-.5)*Math.min(.0019,span/notes.length*.55):0;
        const offset=strum?span*x**(up?1.18:.88)+drift:0;
        const balance=strum?(up?1.06-.39*x*x:1-.025*x):1;
        const alt=live&&!strum&&fast&&state.count%2&&voice[s]?.m===m&&key!=='acoustic'&&key!=='nylon';
        note(s,m,t+offset,amp*balance,mute,art,alt?'alternate':firm?'accent':art);
      });
    }
    const overhead=ac.createBiquadFilter();
    overhead.type='lowpass';overhead.frequency.value=samples?.rhythm?.k?15400:11200;overhead.Q.value=.55;
    overhead.connect(buses.drums);
    const kit=makeKit(ac,overhead,track,samples?.rhythm);
    function drum(k,t,velocity){kit(k,t,velocity<0?-velocity:velocity===2?1:.69);}
    const bassBank=samples?.rhythm?.[bassStyle(project)];
    let lastBass=-1,repeat=0;
    const bassCut=ac.createBiquadFilter(),bassBody=ac.createBiquadFilter(),bassAttack=ac.createBiquadFilter();
    bassCut.type='highpass';bassCut.frequency.value=55;bassCut.Q.value=.7;
    bassBody.type='peaking';bassBody.frequency.value=230;bassBody.Q.value=.85;bassBody.gain.value=2;
    bassAttack.type='peaking';bassAttack.frequency.value=1150;bassAttack.Q.value=.85;bassAttack.gain.value=4.5;
    bassCut.connect(bassBody);bassBody.connect(bassAttack);bassAttack.connect(buses.bass);
    function bass(c,t,j,beat,event=null){
      if(!c)return;
      const m=event?event.n:28+pc(c.root-4);
      const target=event?bassCut:buses.bass;
      const velocity=event?event.v:1;
      if(bassBank){
        const src=ac.createBufferSource(),g=ac.createGain();
        repeat=lastBass===m?repeat+1:0;lastBass=m;
        // Alternate adjacent recorded attacks, transposed back to the same pitch.
        const index=Math.min(11,m-28);
        const shift=repeat%2===0?0:index===0?1:index===11?-1:repeat%4===1?1:-1;
        src.buffer=bassBank[index+shift];
        src.playbackRate.value=2**((m-28-index-shift)/12);
        const skip=repeat%2 ? .001 : 0;
        const level=.91*velocity*(event?1.12:1)*(j===0?1.06:j%16?.91:1)*(.98+Math.random()*.04);
        const length=Math.min((src.buffer.duration-skip)/src.playbackRate.value-.01,beat*(repeat%2?.94:.99));
        const release=Math.min(.092,length*.24);
        g.gain.setValueAtTime(0,t);
        g.gain.linearRampToValueAtTime(level,t+(skip?.0035:.001));
        g.gain.setValueAtTime(level,t+length-release);
        g.gain.linearRampToValueAtTime(0,t+length);
        src.connect(g);g.connect(target);track(src,t,t+length,skip);
        return;
      }
      const src=ac.createOscillator(),g=ac.createGain();src.type='triangle';
      const hz=440*2**((m-69)/12),dur=Math.min(.8,beat*.96);
      src.frequency.setValueAtTime(hz*1.024,t);src.frequency.exponentialRampToValueAtTime(hz,t+.028);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.32*velocity,t+.006);
      g.gain.exponentialRampToValueAtTime(.13,t+dur*.78);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      src.connect(g);g.connect(target);track(src,t,t+dur+.01);
      const overtone=ac.createOscillator(),pick=ac.createGain();
      overtone.frequency.value=hz*2.002;pick.gain.setValueAtTime(.0001,t);
      pick.gain.linearRampToValueAtTime(.105,t+.003);
      pick.gain.exponentialRampToValueAtTime(.0001,t+dur*.91);
      overtone.connect(pick);pick.connect(target);track(overtone,t,t+dur);}
    function tick(i,t,strings=true,drums=true,bassOn=true){
      const len=project.beats*8,b=project.bars[Math.floor(i/len)],j=i%len;if(!b)return;
      if(strings&&project.enabled.guitar)states.forEach((state,l)=>{
        const a=part(b,l),c=atChord(a,j),sound=toneAt(project,b,l);
        const mixGain=Number.isFinite(a.mixGain)?bound(a.mixGain,0,3):1;
        if(state.mixGain!==mixGain){
          state.mixGain=mixGain;state.gain.mixLevel=state.baseGain*mixGain;
          state.gain.gain.setTargetAtTime(state.gain.mixLevel,t,.012);
          if(state.gain.hallSend)state.gain.hallSend.gain.setTargetAtTime(state.gain.mixLevel*.93,t,.012);
        }
        const sig=(c?.f?.join(',')||c?.name||'rest')+':'+sound;
        if(state.sig!==sig){
          const next=frets(c)?.f;
          state.voice.forEach((v,s)=>{
            if(!v)return;
            if(state.sound===sound&&next?.[s]>=0&&v.m===OPEN_MIDI[s]+next[s])return;
            for(const tail of v.tails||[])release(tail,t,.009);
            release(v,t,.009);state.voice[s]=null;
          });
          state.sig=sig;state.sound=sound;
        }
        if(a.guitar[j]!=='-'&&project.tracks?.[l]?.on!==false)guitar(c,a.guitar[j],t+l*.003,l,sound);
      });
      if(drums&&project.enabled.drums)for(const [k] of DRUMS)if(b.drums[k][j])drum(k,t,b.drums[k][j]);
      if(bassOn&&project.enabled.bass){
        const beat=60/project.bpm*(b.stretch||1);
        if(Array.isArray(b.bassLine)){
          const event=b.bassLine.find(x=>x.at===j);
          if(event)bass({root:event.n%12},t,j,beat*event.d/8,event);
        }else if(j%8===0&&b.bassNote!==-1)bass(b.bassNote==null?atChord(b,j):{root:b.bassNote},t,j,beat);
      }
    }
    function stopEngine(){const now=ac.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.009);for(const s of sources){try{s.stop(now+.04)}catch{}}setTimeout(()=>{master.disconnect();compressor.disconnect();},90);}
    return {tick,guitar,drum,buses,stop:stopEngine,setRing(v){ring=bound(v,0,100);}};
  }
  let audio=null,previewEngine=null,previewTimer=0,previewToken=0,playToken=0;
  const transport={running:false,loading:false,cursor:0,next:0,start:0,startTick:0,timer:0,raf:0,engine:null};
  // One reversible clock for the studio, song player and offline export.
  // Positions are in 32nd-note ticks. Extend the clock for loops and count-in.
  function clock(p){
    const len=p.beats*8,count=len*p.bars.length,unit=60/p.bpm/8;
    const start=[0];
    for(const b of p.bars)start.push(start.at(-1)+unit*len*(b.stretch||1));
    const total=start.at(-1);
    function seconds(i){
      if(i<0)return i*unit;
      const round=Math.floor(i/count),local=i%count,n=Math.floor(local/len);
      return round*total+start[n]+(local%len)*(start[n+1]-start[n])/len;
    }
    function ticks(t){
      if(t<0)return t/unit;
      const round=Math.floor(t/total),local=t%total;
      let a=0,b=p.bars.length;
      while(b-a>1){const mid=(a+b)>>1;if(start[mid]<=local)a=mid;else b=mid;}
      return round*count+len*(a+(local-start[a])/(start[a+1]-start[a]));
    }
    return {seconds,ticks,total};
  }
  const witnessStarts=[1.38,7.40,13.43,19.40,25.35,31.21,37.04,42.92,48.74,54.63,
    60.47,66.28,72.13,77.98,83.80,89.63,95.43,101.23,107.02,112.81,
    118.72,124.60,130.43,136.25,142.10,148.01,153.89,159.81,165.69,171.43];
  function audioContext(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Этот браузер не поддерживает Web Audio.');if(!audio)audio=new C();if(audio.state==='suspended')audio.resume();return audio;}
  function stopPreview(){previewToken++;clearTimeout(previewTimer);if(previewEngine){previewEngine.stop();previewEngine=null;}}
  async function preview(c){if(transport.running||transport.loading||!c)return;let token;
    try{stopPreview();token=previewToken;const ac=audioContext(),p=copy(current);p.tone=toneAt(p,p.bars[selected],lane);p.tracks=[trackInfo(p.tone)];p.enabled.guitar=true;p.vol.guitar=Math.max(55,p.vol.guitar);
      const samples=await prepareGuitar(ac,p,c);if(token!==previewToken)return;
      reportGuitar(samples);previewEngine=engine(ac,p,ac.destination,samples);previewEngine.guitar(c,'D',ac.currentTime+.045);previewTimer=setTimeout(stopPreview,2600);
    }catch(e){if(token===previewToken)toast(e.message);}
  }
  function updateTransport(){
    if(!$s('#st-time'))return;const t=transport,len=current.bars.length*current.beats*8,timeline=t.running?t.timeline:clock(current);
    if(t.running&&audio){const i=timeline.ticks(timeline.seconds(t.startTick)+Math.max(0,audio.currentTime-t.start));t.cursor=looping?i%len:Math.min(len,i);}
    const v=bound(t.cursor/len,0,1),barIndex=Math.min(current.bars.length-1,Math.floor(t.cursor/(current.beats*8))),tick=Math.floor(t.cursor%(current.beats*8)/step())*step();
    $s('#st-time').textContent=fmtTime(timeline.seconds(t.cursor))+' / '+fmtTime(timeline.total);$s('#st-progress').style.width=(v*100)+'%';$s('.st-progress').setAttribute('aria-valuenow',Math.round(v*100));
    $s('#st-play').textContent=t.loading?'… Загрузка звука':t.running?'Ⅱ Пауза':'▶ Играть';
    const live=$s('#st-live');
    live.hidden=!t.running;
    if(live.dataset.jump!==String(barIndex)){
      live.dataset.jump=barIndex;live.textContent='▶ К такту '+(barIndex+1);
    }
    all('[data-bar]').forEach(e=>e.classList.toggle('playing',t.running&&Number(e.dataset.bar)===barIndex));
    highlightTab(root,t.running&&barIndex===selected?t.cursor%(current.beats*8):-1);
    all('[data-cell]').forEach(e=>e.classList.toggle('playing',t.running&&barIndex===selected&&Number(e.dataset.tick)===tick));
  }
  function stop(reset=true){
    playToken++;if(transport.running)updateTransport();transport.running=false;transport.loading=false;clearInterval(transport.timer);cancelAnimationFrame(transport.raf);
    if(transport.engine){transport.engine.stop();transport.engine=null;}stopPreview();if(reset)transport.cursor=0;updateTransport();
  }
  async function play(from){
    stop(false);const len=current.bars.length*current.beats*8,token=playToken;
    try{const ac=audioContext();const t=transport,p=copy(current);t.cursor=bound(Math.floor(from??t.cursor),0,len);if(t.cursor===len)t.cursor=0;
      t.loading=true;updateTransport();const samples=await prepareGuitar(ac,p);if(token!==playToken)return;
      reportGuitar(samples);t.loading=false;t.startTick=t.cursor;t.start=ac.currentTime+.07;t.next=0;t.engine=engine(ac,p,ac.destination,samples);t.running=true;
      const timeline=t.timeline=clock(p),origin=timeline.seconds(t.startTick);
      const schedule=()=>{
        if(!t.running)return;
        const now=ac.currentTime;
        const due=timeline.ticks(origin+Math.max(0,now-t.start));
        t.next=Math.max(t.next,Math.floor(due)-t.startTick);
        while(true){
          const j=t.startTick+t.next;
          if(!looping&&j>=len)break;
          const time=t.start+timeline.seconds(j)-origin;
          if(time>=now+.13)break;
          if(time>=now-.015)t.engine.tick(j%len,Math.max(now,time));
          t.next++;
        }
      };
      const frame=()=>{if(!t.running)return;updateTransport();if(!looping&&audio.currentTime>=t.start+timeline.total-origin+.10){stop(false);t.cursor=len;updateTransport();return;}t.raf=requestAnimationFrame(frame);};
      schedule();t.timer=setInterval(schedule,25);frame();
    }catch(e){if(token===playToken){stop();toast(e.message);}}
  }
  let exporting=false;
  async function exportWav(){
    if(exporting)return;const p=copy(current),timeline=clock(p),seconds=timeline.total;
    if(seconds>300){toast('Экспорт WAV ограничен 5 минутами. JSON сохраняется без этого ограничения.');return;}
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){toast('Экспорт WAV не поддерживается браузером');return;}
    exporting=true;stop(false);toast('Подготавливаем WAV…');
    try{const sr=44100,ac=new Offline(2,Math.ceil((seconds+4)*sr),sr),recordings=await prepareGuitar(ac,p),e=engine(ac,p,ac.destination,recordings);
      // Schedule in short windows so the offline graph does not run thousands
      // of future sources for every 128-sample rendering quantum.
      let cursor=0;
      const schedule=until=>{while(cursor<p.bars.length*p.beats*8&&timeline.seconds(cursor)<until){e.tick(cursor,timeline.seconds(cursor));cursor++;}};
      if(ac.suspend&&ac.resume){
        schedule(4);
        for(let t=3;t<seconds;t+=3)ac.suspend(t).then(()=>{schedule(t+4);ac.resume();});
      }else schedule(Infinity);
      const b=await ac.startRendering(),samples=b.getChannelData(0),right=b.getChannelData(1),data=new ArrayBuffer(44+samples.length*4),v=new DataView(data);
      const str=(off,s)=>[...s].forEach((x,i)=>v.setUint8(off+i,x.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,data.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples.length*4,true);
      for(let i=0;i<samples.length;i++){v.setInt16(44+i*4,bound(samples[i],-1,1)*32767,true);v.setInt16(46+i*4,bound(right[i],-1,1)*32767,true);}
      download(data,p.title.replace(/[<>:"/\\|?*]/g,'_')+'.wav','audio/wav');toast('WAV готов');
    }catch(e){toast('Не удалось экспортировать WAV: '+e.message);}finally{exporting=false;}
  }
  // Move only chord values. Timing, rhythm and the other lanes remain in place.
  function moveChord(p,track,from,to){
    const slots=p.bars.flatMap(b=>part(b,track).chords);
    const a=slots.indexOf(from),b=slots.indexOf(to);
    if(a<0||b<0||a===b)return;
    const value=from.c;
    if(!to.c)from.c=null;
    else for(let i=a,d=Math.sign(b-a);i!==b;i+=d)slots[i].c=slots[i+d].c;
    to.c=value;
  }
  // Selection belongs to the active guitar. Clipboard entries are independent
  // snapshots, so they also work after a project switch or an undo.
  let marked=new Set(), anchor=null, chordClip=null, drag=null;
  function resetMarks(){
    marked.clear();
    anchor=null;
  }
  function slotAt(el){
    const card=el?.closest('[data-bar]');
    if(!card)return null;
    const node=el.closest('[data-slot]')||card.querySelector('[data-slot]');
    const index=+card.dataset.bar;
    return {node,index,slot:part(current.bars[index]).chords[+node.dataset.slot]};
  }
  function visibleSlots(){
    return all('.st-bars [data-slot]').map(slotAt);
  }
  function paintMarks(){
    for(const {node,slot} of visibleSlots()){
      node.classList.toggle('st-marked',marked.has(slot));
    }
    const status=$s('.st-selection');
    status.textContent=marked.size?'Выбрано: '+marked.size:'Выделите аккорды рамкой';
    $s('[data-act=copychords]').disabled=!marked.size;
    $s('[data-act=pastechords]').disabled=!chordClip;
    $s('[data-act=unmark]').disabled=!marked.size;
  }
  function selectCard(e){
    const {index,slot}=slotAt(e.target);
    const single=e.target.closest('[data-slot]');
    const items=single?[slot]:part(current.bars[index]).chords;
    const additive=e.ctrlKey||e.metaKey;
    if(e.shiftKey&&anchor){
      const slots=current.bars.flatMap(b=>part(b).chords);
      const a=slots.indexOf(anchor),b=slots.indexOf(slot);
      if(!additive)marked.clear();
      for(const x of slots.slice(Math.min(a,b),Math.max(a,b)+1))marked.add(x);
    }else{
      const remove=additive&&items.every(x=>marked.has(x));
      if(!additive)marked.clear();
      for(const x of items)remove?marked.delete(x):marked.add(x);
      anchor=slot;
    }
    selected=index;
    picked=slot.at;
    ensureResolution();
    render();
  }
  function chordSpans(project,track){
    const len=project.beats*TICKS;
    return project.bars.flatMap(main=>{
      const slots=part(main,track).chords;
      return slots.map((slot,i)=>({slot,duration:(slots[i+1]?.at??len)-slot.at}));
    });
  }
  function copyChords(){
    if(!marked.size)return;
    const entries=chordSpans(current,lane).filter(x=>marked.has(x.slot))
      .map(({slot,duration})=>({duration,c:copy(slot.c)}));
    chordClip={beats:current.beats,entries};
    paintMarks();
    toast('Скопировано: '+entries.length+' · Выберите место и нажмите Ctrl+V');
  }
  // Replace only the occupied time span. Restore the previous chord at the
  // right edge and repeat a held chord where it crosses a bar line.
  function pasteChords(){
    if(!chordClip)return;
    const len=current.beats*TICKS,start=selected*len+picked;
    let elapsed=0;
    const events=chordClip.entries.map(({duration,c})=>{
      const at=start+Math.round(elapsed*current.beats/chordClip.beats);
      elapsed+=duration;
      return {at,c:copy(c)};
    });
    const end=start+Math.round(elapsed*current.beats/chordClip.beats);
    if(end>MAX*len)return toast('Вставка выходит за пределы 256 тактов');
    if(events.some((x,i)=>x.at>=(events[i+1]?.at??end)))return toast('Для этих смен нужен исходный размер такта');
    mutate(()=>{
      const rhythm=copy(bar().guitar);
      let cursor=0;
      for(let i=selected;i*len<end;i++){
        if(!current.bars[i])appendSilentBar(rhythm);
        const track=part(current.bars[i]),base=i*len;
        const left=Math.max(0,start-base),right=Math.min(len,end-base);
        const old=track.chords;
        const result=old.filter(x=>x.at<left);
        if(events[cursor]?.at!==base+left){
          result.push({at:left,c:copy(events[cursor-1].c)});
        }
        while(cursor<events.length&&events[cursor].at<base+right){
          const event=events[cursor++];
          result.push({at:event.at-base,c:event.c});
        }
        for(const x of result)if(x.at>=left)marked.add(x);
        if(right<len&&!old.some(x=>x.at===right))result.push({at:right,c:copy(atChord(track,right))});
        track.chords=result.concat(old.filter(x=>x.at>=right));
      }
      anchor=marked.values().next().value;
    });
    animatePlacement();
  }
  function motionAllowed(){
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function animatePlacement(){
    if(!motionAllowed())return;
    for(const node of all('.st-marked')){
      node.animate([{transform:'translateY(-5px) scale(1.05)',opacity:.65},{transform:'none',opacity:1}],
        {duration:230,easing:'ease-out'});
    }
  }
  // Pack the remaining music around the drop position. Split sustained
  // chords at bar lines because each bar must have an event at tick zero.
  function moveGroup(project,track,items,target){
    const len=project.beats*TICKS;
    const spans=chordSpans(project,track);
    const moving=spans.filter(x=>items.has(x.slot));
    const remaining=spans.filter(x=>!items.has(x.slot));
    const duration=moving.reduce((sum,x)=>sum+x.duration,0);
    const start=Math.min(target,project.bars.length*len-duration);
    const bars=project.bars.map(()=>[]);
    const placed=new Set(),origins=new Map();
    let tick=0;
    function write(slot,ticks){
      while(ticks>0){
        const at=tick%len,n=Math.min(ticks,len-at);
        const next={at,c:copy(slot.c)};
        bars[Math.floor(tick/len)].push(next);
        origins.set(next,slot);
        if(items.has(slot))placed.add(next);
        tick+=n;
        ticks-=n;
      }
    }
    for(const span of remaining){
      if(tick<start){
        const before=Math.min(span.duration,start-tick);
        write(span.slot,before);
        span.duration-=before;
      }
      if(tick===start)for(const x of moving)write(x.slot,x.duration);
      write(span.slot,span.duration);
    }
    bars.forEach((chords,i)=>part(project.bars[i],track).chords=chords);
    return {placed,origins};
  }
  function moveSelection(d,dst){
    const slots=current.bars.flatMap(b=>part(b).chords);
    const chosen=slots.filter(x=>d.items.has(x));
    if(!chosen.length||d.items.has(dst.slot))return;
    const previous=new Map(visibleSlots().map(({node,slot})=>[slot,node.getBoundingClientRect()]));
    let origins;
    mutate(()=>{
      if(chosen.length===1){
        const order=slots.filter(x=>x!==chosen[0]);
        order.splice(slots.indexOf(dst.slot),0,chosen[0]);
        origins=new Map(slots.map((slot,i)=>[slot,order[i]]));
        moveChord(current,lane,chosen[0],dst.slot);
        marked.add(dst.slot);
      }else{
        const result=moveGroup(current,lane,d.items,dst.index*current.beats*TICKS+dst.slot.at);
        marked=result.placed;
        origins=result.origins;
      }
      anchor=marked.values().next().value;
      selected=current.bars.findIndex(b=>part(b).chords.includes(anchor));
      picked=anchor.at;
    });
    if(!motionAllowed())return;
    for(const {slot,node} of visibleSlots()){
      const before=previous.get(origins.get(slot));
      if(!before)continue;
      const after=node.getBoundingClientRect();
      const dx=before.left-after.left,dy=before.top-after.top;
      if(dx||dy)node.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],
        {duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  }
  root.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0||e.pointerType==='touch'||!e.target.closest('.st-bars'))return;
    const src=slotAt(e.target);
    const moving=e.target.closest('[data-slot]')&&!e.shiftKey&&(src.slot.c||marked.has(src.slot)&&marked.size>1);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,selected,picked,moving,
      items:moving&&!marked.has(src.slot)?new Set([src.slot]):new Set(marked),
      additive:e.ctrlKey||e.metaKey,anchor};
  });
  function drawBox(d,x,y){
    const left=Math.min(x,d.x),top=Math.min(y,d.y);
    Object.assign(d.ghost.style,{left:left+'px',top:top+'px',width:Math.abs(x-d.x)+'px',height:Math.abs(y-d.y)+'px'});
    marked=new Set(d.additive?d.items:[]);
    for(const {node,slot} of visibleSlots()){
      const rect=node.getBoundingClientRect();
      if(rect.right>=left&&rect.left<=Math.max(x,d.x)&&rect.bottom>=top&&rect.top<=Math.max(y,d.y))marked.add(slot);
    }
    anchor=marked.values().next().value;
    paintMarks();
  }
  function destination(el){
    const jump=el?.closest('[data-jump]:not(:disabled)');
    if(!jump)return slotAt(el);
    const index=+jump.dataset.jump;
    return {node:jump,index,slot:part(current.bars[index]).chords[0]};
  }
  function dragOver(d,el){
    const dst=destination(el);
    if(d.hover===dst?.node)return;
    clearTimeout(d.timer);
    d.hover?.classList.remove('st-target');
    d.hover=dst?.node;
    d.hover?.classList.add('st-target');
    const destinationLabel=d.ghost.querySelector('small');
    destinationLabel.textContent=dst?'Такт '+(dst.index+1):'Перетащите на такт или часть';
    const len=current.beats*TICKS;
    const start=dst?Math.min(dst.index*len+dst.slot.at,current.bars.length*len-d.duration):0;
    for(const {node,index,slot} of visibleSlots()){
      const at=index*len+slot.at;
      node.classList.toggle('st-range',!!dst&&d.items.size>1&&at>=start&&at<start+d.duration);
    }
    if(d.hover?.hasAttribute('data-jump')&&dst.index!==selected){
      d.timer=setTimeout(()=>{
        chooseBar(dst.index);
        for(const {node,slot} of visibleSlots())node.classList.toggle('st-lift',d.items.has(slot));
      },500);
    }
  }
  window.addEventListener('pointermove',e=>{
    const d=drag;
    if(!d||d.id!==e.pointerId)return;
    if(!d.ghost){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;
      root.setPointerCapture(d.id);
      d.ghost=document.createElement('div');
      d.ghost.className=d.moving?'st-ghost':'st-marquee';
      if(d.moving){
        const spans=chordSpans(current,lane).filter(x=>d.items.has(x.slot));
        d.duration=spans.reduce((sum,x)=>sum+x.duration,0);
        const names=spans.map(x=>label(x.slot.c));
        d.ghost.textContent=names.slice(0,4).join(' · ')+(names.length>4?'  +'+(names.length-4):'');
        d.ghost.append(document.createElement('small'));
        for(const {node,slot} of visibleSlots())node.classList.toggle('st-lift',d.items.has(slot));
      }
      document.body.append(d.ghost);
    }
    if(!d.moving)return drawBox(d,e.clientX,e.clientY);
    d.ghost.style.transform='translate('+(e.clientX+12)+'px,'+(e.clientY+14)+'px)';
    dragOver(d,document.elementFromPoint(e.clientX,e.clientY));
  });
  function endDrag(e){
    if(!drag||e?.pointerId!=null&&e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    clearTimeout(d.timer);
    if(!d.ghost)return;
    d.ghost.remove();
    d.hover?.classList.remove('st-target');
    for(const node of all('.st-lift,.st-range'))node.classList.remove('st-lift','st-range');
    if(root.hasPointerCapture(d.id))root.releasePointerCapture(d.id);
    const dropped=e?.type==='pointerup';
    if(!d.moving){
      if(!dropped){marked=d.items;anchor=d.anchor;paintMarks();}
      else if(marked.size){
        selected=current.bars.findIndex(b=>part(b).chords.includes(anchor));
        picked=anchor.at;ensureResolution();render();
      }
      return;
    }
    const dst=dropped&&destination(document.elementFromPoint(e.clientX,e.clientY));
    if(dst&&!d.items.has(dst.slot))moveSelection(d,dst);
    else if(selected!==d.selected){selected=d.selected;picked=d.picked;ensureResolution();render();}
  }
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  window.addEventListener('blur',endDrag);
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||!root.getClientRects().length||$s('dialog[open]')||
       e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(e.key==='Escape'){
      if(drag)endDrag();
      else{resetMarks();paintMarks();}
      return;
    }
    if(drag||!(e.ctrlKey||e.metaKey)||e.altKey)return;
    if(e.code==='KeyC'&&marked.size&&!window.getSelection()?.toString())copyChords();
    else if(e.code==='KeyV'&&chordClip)pasteChords();
    else if(e.code==='KeyZ')e.shiftKey?restore(redo,undo):restore(undo,redo);
    else return;
    e.preventDefault();
  });

  root.addEventListener('keydown',e=>{
    if((e.target.id==='st-go'||e.target.dataset.lyric!==undefined)&&e.key==='Enter')e.target.blur();
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.jump!==undefined){chooseBar(+b.dataset.jump);return;}
    if(b.dataset.lane!==undefined){resetMarks();lane=+b.dataset.lane;ensureResolution();render();return;}
    if(b.dataset.bar!==undefined){selectCard(e);return;}
    if(b.dataset.palette){palette=b.dataset.palette;chromatic=current.key;render();return;}
    if(b.dataset.tool){tool=b.dataset.tool;all('[data-tool]').forEach(x=>{x.classList.toggle('selected',x.dataset.tool===tool);x.setAttribute('aria-pressed',x.dataset.tool===tool);});return;}
    if(b.dataset.chord){const [r,k]=b.dataset.chord.split(':');setChord({root:+r,kind:k,name:b.dataset.name});return;}
    if(b.dataset.cell){const t=+b.dataset.tick;if(b.dataset.cell==='chord'){resetMarks();picked=t;render();return;}
      if(b.dataset.cell==='guitar'){const v=fret!==''&&/^[1-6]$/.test(tool)?tool+':'+fret:tool;mutate(()=>bar().guitar[t]=bar().guitar[t]===v?'-':v);}
      else{mutate(()=>whole().drums[b.dataset.drum][t]=(Math.max(1*(whole().drums[b.dataset.drum][t]<0),whole().drums[b.dataset.drum][t])+1)%3);}return;}
    const a=b.dataset.act;
    if(a==='copychords')return copyChords();
    if(a==='pastechords')return pasteChords();
    if(a==='unmark'){resetMarks();paintMarks();return;}
    if(a==='layer'&&current.tracks.length<4)mutate(()=>{
      current.tracks.push(trackInfo('clean'));
      for(const b of current.bars)(b.parts??=[]).push({chords:copy(part(b).chords),guitar:Array(current.beats*8).fill('-')});
      lane=current.tracks.length-1;
    });
    else if(a==='drop'&&lane)mutate(()=>{current.tracks.splice(lane,1);for(const b of current.bars)b.parts.splice(lane-1,1);lane--;});
    else if(a==='course'||a==='melody'){history.replaceState({v:a},'');show(a);}
    else if(a==='play'){transport.running||transport.loading?stop(false):play();}
    else if(a==='stop')stop(true);
    else if(a==='from')play(selected*current.beats*8+picked);
    else if(a==='loop'){if(transport.running||transport.loading)stop(false);looping=!looping;render();}
    else if(a==='save'){persist();toast(storageOK?'Композиция сохранена':'Сохранение не удалось — экспортируйте JSON');}
    else if(a==='removeproject')removeProject();
    else if(a==='restoreproject')restoreProject();
    else if(a==='copyfrom')showTransfer();
    else if(a==='cancelcopy')$s('#st-transfer').close();
    else if(a==='publish'){const p=copy(current);p.title=$s('#st-title').value.trim().slice(0,100)||current.title;publishStudioSong(p);}
    else if(a==='new'){const p=newProject();projects.push(p);switchProject(p);}
    else if(a==='import')$s('#st-import').click();
    else if(a==='export')download(JSON.stringify({format:'guitar-studio',version:1,project:current},null,2),filename()+'.json','application/json');
    else if(a==='wav')exportWav();
    else if(a==='undo')restore(undo,redo);
    else if(a==='redo')restore(redo,undo);
    else if(['rename','split','merge'].includes(a)){
      const g=sections(current).find(x=>selected<x.end);
      if(a==='merge')mutate(()=>delete current.bars[g.start].section);
      else{
        const i=a==='split'?selected:g.start;
        const name=prompt('Название части с такта '+(i+1),a==='split'?'Куплет':g.name)?.trim();
        if(name)mutate(()=>current.bars[i].section=name.slice(0,60));
      }
    }
    else if(a==='add')addBar();
    else if(a==='duplicate')duplicateBar();
    else if(a==='left')moveBar(-1);
    else if(a==='right')moveBar(1);
    else if(a==='delete'&&current.bars.length>1)mutate(()=>{const next=current.bars[selected+1];
      if(whole().section&&next&&!next.section)next.section=whole().section;
      current.bars.splice(selected,1);picked=0;});
    else if(a==='preview')preview(atChord(bar(),picked));
    else if(a==='appendchord')addBar(atChord(bar(),picked));
    else if(a==='rest')setChord(null);
    else if(a==='removechord')mutate(()=>{bar().chords=bar().chords.filter(x=>x.at!==picked);if(picked===0)bar().chords.unshift({at:0,c:null});});
    else if(a==='applyrhythm')mutate(()=>{const src=copy(bar());for(const b of current.bars){part(b).guitar=copy(src.guitar);b.drums=copy(whole().drums);}});
    else if(a==='clear')mutate(()=>{bar().guitar.fill('-');for(const [k] of DRUMS)whole().drums[k].fill(0);});
  });
  root.addEventListener('change',async e=>{
    const el=e.target,v=el.value;
    if(el.dataset.lyric!==undefined){saveLyric(el);return;}
    if(el.id==='st-title'){const title=v.trim().slice(0,100)||'Без названия';if(title!==current.title){undo.push(copy(current));if(undo.length>40)undo.shift();redo=[];current.title=title;$s('#st-project').selectedOptions[0].textContent=title;$s('[data-act=undo]').disabled=false;$s('[data-act=redo]').disabled=true;}el.value=title;persist();}
    else if(el.id==='st-section')chooseBar(+v);
    else if(el.id==='st-go')chooseBar(bound(Math.round(+v||1),1,current.bars.length)-1);
    else if(el.id==='st-tab-lane'){resetMarks();lane=+v;ensureResolution();render();}
    else if(el.id==='st-project'){const p=projects.find(p=>p.id===v);if(p)switchProject(p);}
    else if(el.id==='st-bpm')mutate(()=>current.bpm=bound(Math.round(+v||100),30,260));
    else if(el.id==='st-meter')changeMeter(+v);
    else if(el.id==='st-key')mutate(()=>{current.key=+v;chromatic=+v;});
    else if(el.id==='st-mode')mutate(()=>current.mode=v);
    else if(el.id==='bassStyle')mutate(()=>current.bassStyle=v);
    else if(el.id==='bassNote')mutate(()=>{delete whole().bassLine;if(v==='')delete whole().bassNote;else whole().bassNote=+v;});
    else if(el.id==='bassLine'){
      try{const notes=parseBassLine(v,current.beats*TICKS);mutate(()=>{if(notes.length)whole().bassLine=notes;else delete whole().bassLine;});}
      catch(err){alert(err.message);el.value=bassLineText(whole());}
    }
    else if(el.id==='fret')fret=v;
    else if(el.id==='audible')mutate(()=>current.tracks[lane].on=el.checked);
    else if(el.id==='level'||el.id==='pan')mutate(()=>current.tracks[lane][el.id]=bound(+v,el.id==='pan'?-100:0,100));
    else if(el.id==='barTone')mutate(()=>bar().tone=v);
    else if(el.id==='barMixGain')mutate(()=>{const n=bound(Number(v)||0,0,300)/100;if(n===1)delete bar().mixGain;else bar().mixGain=n;});
    else if(el.id==='st-tone'){mutate(()=>{current.tracks[lane].tone=v;if(!lane)current.tone=v;});preview(atChord(bar(),picked));}
    else if(el.id==='st-soft-repeat'){mutate(()=>current.softRepeat=el.checked);}
    else if(el.id==='st-ring'){
      if(current.ring!==+v){
        undo.push(copy(current));if(undo.length>40)undo.shift();redo=[];
        current.ring=+v;persist();$s('[data-act=undo]').disabled=false;$s('[data-act=redo]').disabled=true;
      }
    }
    else if(el.id==='st-live-feel'){mutate(()=>current.liveFeel=el.checked);}
    else if(el.id==='st-resolution'){resolution=+v;ensureResolution();if(resolution!==+v)toast('Есть ноты между шагами: сохранена подробная сетка');render();}
    else if(el.id==='st-chromatic'){chromatic=+v;$s('#st-chords').innerHTML=paletteHTML();}
    else if(el.id==='st-gpreset'&&v)guitarPreset(v);
    else if(el.id==='st-dpreset'&&v)drumPreset(v);
    else if(el.dataset.enabled)mutate(()=>current.enabled[el.dataset.enabled]=el.checked);
    else if(el.dataset.volume)mutate(()=>current.vol[el.dataset.volume]=+v);
    else if(el.id==='st-import'){const f=el.files[0];if(!f)return;try{if(f.size>4e6)throw Error('Файл слишком большой');const data=JSON.parse(await f.text()),p=sanitize(data.project||data);p.id=id();projects.push(p);switchProject(p);toast('Проект загружен');}catch(err){toast('Ошибка импорта: '+err.message);}finally{el.value='';}}
  });
  root.addEventListener('input',e=>{
    if(e.target.id==='st-ring'){
      $s('#ringValue').textContent=e.target.value+'%';
      transport.engine?.setRing(+e.target.value);
    }
    if(e.target.dataset.volume)e.target.nextElementSibling.textContent=e.target.value+'%';});
  // Save title even when the page is closed before focus leaves the input.
  window.addEventListener('pagehide',()=>{const active=document.activeElement;if(active?.dataset?.lyric!==undefined&&root.contains(active))saveLyric(active);const title=$s('#st-title');if(title)current.title=title.value.trim().slice(0,100)||'Без названия';persist();stop(true);});
  /* The course shares the actual studio model and synthesizer, not a mock player.
     Auditions are isolated from the selected studio project. */
  let courseAudio=null;
  function stopCourseAudio(){
    if(!courseAudio)return;
    const t=courseAudio;courseAudio=null;clearInterval(t.timer);cancelAnimationFrame(t.raf);t.engine?.stop();
  }
  async function playCourseAudio(project,onProgress,onEnd,onError){
    stopCourseAudio();stopPreview();if(transport.running||transport.loading)stop(true);
    let ac,p,t;
    try{p=sanitize(project);if(p.bars.length>16)throw Error('Учебный пример ограничен 16 тактами');ac=audioContext();t={engine:null,timer:0,raf:0,next:0,start:0};}
    catch(e){onError?.(e);return;}
    // Construct the session before awaiting resume so changing a lesson cancels it.
    courseAudio=t;
    try{
      if(ac.state!=='running')await ac.resume();
      if(courseAudio!==t)return;
      const samples=await prepareGuitar(ac,p);if(courseAudio!==t)return;
      t.engine=engine(ac,p,ac.destination,samples);
      const count=p.bars.length*p.beats*8,unit=60/p.bpm/8;t.start=ac.currentTime+.07;
      const schedule=()=>{if(courseAudio!==t)return;try{
        t.next=Math.max(t.next,Math.floor((ac.currentTime-t.start)/unit));
        while(t.next<count&&t.start+t.next*unit<ac.currentTime+.13){
          const time=t.start+t.next*unit;if(time>=ac.currentTime-.015)t.engine.tick(t.next,Math.max(ac.currentTime,time));t.next++;
        }
      }catch(e){stopCourseAudio();onError?.(e);}};
      const frame=()=>{if(courseAudio!==t)return;const pos=Math.max(0,(ac.currentTime-t.start)/unit);
        onProgress?.(Math.min(pos/count,1),Math.min(count-1,Math.floor(pos)));
        if(pos>=count+.1/unit){stopCourseAudio();onEnd?.();return;}t.raf=requestAnimationFrame(frame);
      };
      schedule();if(courseAudio!==t)return;t.timer=setInterval(schedule,25);frame();
    }catch(e){if(courseAudio===t){stopCourseAudio();onError?.(e);}}
  }
  function arrange(song,parsed,choice=-1,easy=false){
    const p=newProject(song.title),len=song.bpb*8;
    const witness=song.id==='witness'&&song.ver>=5&&parsed.total===468&&song.bpb===4&&choice<0&&song.chart===(easy?DEFAULT_SONGS.find(s=>s.id==='witness').easy:DEFAULT_SONGS.find(s=>s.id==='witness')).chart;
    p.beats=song.bpb;p.bpm=song.bpm;p.liveFeel=true;p.tone=witness?'hall':'acoustic';
    p.tracks=[trackInfo(p.tone)];p.bars=[];
    if(witness){
      p.key=2;p.mode='minor';p.enabled.bass=true;p.bassStyle='pick';p.vol={guitar:72,bass:69,drums:60};
      if(!easy){p.tracks[0].pan=-63;p.tracks.push({...trackInfo('hall'),level:73,pan:64});}
    }
    const tab=song.drumTab?parseDrumTab(song.drumTab):null;
    const markers=new Map();
    for(const sec of parsed.sections||[]){
      const line=sec.lines.find(x=>x.end>x.start);
      if(line&&sec.name)markers.set(Math.ceil(line.start/song.bpb),sec.name.slice(0,60));
    }
    let pos=0;
    for(let n=0;n<Math.ceil(parsed.total/song.bpb);n++){

      const b=defaultBar(p.beats,null);b.chords=[];b.guitar.fill('-');b.parts=[];
      for(const row of Object.values(b.drums))row.fill(0);
      if(markers.has(n))b.section=markers.get(n);
      p.bars.push(b);
      for(let j=0;j<len;j++){
        const beat=n*p.beats+j/8;
        while(parsed.events[pos+1]?.start<=beat)pos++;
        const e=parsed.events[pos];if(!e||beat>=parsed.total)continue;
        if(!j||beat===e.start){
          const f=e.shape?.f.map(v=>v<0?-1:v+(song.capo||0)),s=f?.findIndex(x=>x>=0);
          const root=s>=0?pc(OPEN_MIDI[s]+f[s]):0;
          b.chords.push({at:j,c:s>=0?{root,kind:e.chord.includes('sus2')?'sus2':e.chord.includes('m')?'min':'maj',name:e.chord,f}:null});
        }
        const pat=song.strums?.[choice>=0?choice:e.strum||0]?.pattern||song.strums?.[0]?.pattern||'D-DU-UDU';
        const sl=strumSlot(pat,beat,e.strumStart,p.beats);
        if(sl?.exact&&validActions.has(sl.ch))b.guitar[j]=sl.ch;
        if(!tab?.hits.length&&j%2===0){
          const st=DRUM_STYLES[song.drumStyle]||DRUM_STYLES[0],i=mod(Math.round((beat-e.strumStart)*4),16);
          for(const k of ['k','s','h']){
            const a=p.beats===4?st[k][i]:k==='h'?j%4===0&&'x':k==='k'?j===0&&'x':p.beats>2&&j===Math.floor(p.beats/2)*8&&'x';
            if(a&&a!=='-')b.drums[a==='o'?'o':k][j]=a==='>'||k!=='h'?2:1;
          }
        }
      }
      if(song.id==='witness'&&song.ver>=5&&parsed.total===468&&song.bpb===4&&n<116){
        const section=Math.floor(n/4);
        b.stretch=(witnessStarts[section+1]-witnessStarts[section])*164/960;
      }
      if(witness)score(b,n,easy);
    }
    for(const x of tab?.hits||[]){
      const j=Math.round(x.beat*8),row=p.bars[Math.floor(j/len)]?.drums[x.kind];
      if(row)row[j%len]=-x.vel;
    }
    importLyrics(p,parsed);
    return p;
  }
  function score(b,n,easy){
    const intro=n<12,verse=n>=28&&n<44||n>=60&&n<76,bridge=n>=76&&n<100;
    const chorus=n>=20&&n<28||n>=52&&n<60,final=n===116;
    const second={chords:copy(b.chords),guitar:Array(32).fill('-')};
    const phrase=(a,notes,string=3,step=4)=>{
      a.guitar.fill('-');notes.forEach((v,i)=>{if(v!=null)a.guitar[i*step]=typeof v==='string'?v:string+':'+v;});
    };
    const riff=[
      [7,7,7,7,9,9,10,10],
      [12,12,10,10,9,9,10,9],
      [9,9,9,9,10,10,9,10],
      [9,9,10,10,10,9,10,9]
    ][n%4];
    b.tone=bridge?(n<84?'clean':'hall'):intro||verse||final?'hall':'boost';
    // A separate bass line moves beneath the sustained upper voicings.
    b.bassNote=intro?-1:final?2:(bridge?[2,2,10,0]:verse?[2,5,0,9]:[2,2,0,9])[n%4];
    if(!easy){
      b.parts.push(second);
      if(n<4){
        b.tone='swell';second.tone='harmonic';
        phrase(b,n===0?[13]:n===2?[null,15]:[],1);
        phrase(second,n===0||n===2?[14]:[],1);
      }else if(intro){
        phrase(b,riff);
        if(n%4===0)second.guitar[0]='4:0';
        if(n%4===2){second.chords=[{at:0,c:{root:5,name:'Fsus2 VIII',kind:'sus2',f:[-1,8,10,10,8,8]}}];second.guitar[0]='D';}
        if(n>=8)second.guitar[16]='D';
      }else if(chorus){
        const i=(n-20)%8;
        phrase(second,i===7?['2:11','2:11','2:11','2:11','2:10','2:8','2:11','2:10']:
          [[7,7,'2:10',9,9,10,9,null],[7,7,'2:10',9,9,10,9,null],[10,10,10,9,9,9,7,7],[5,5,7,5,7,null,null,null]][i%4]);
      }else if(bridge){
        // Keep the open D ringing under the moving line. The first eight
        // bars are sparse; the second part joins after the drum fill.
        phrase(b,n%2?[5,5,5,5,3,2,3,'4:7']:['4:0',null,2,2,2,2,5,5]);
        if(n<84){
          if(n%2===0){second.tone='swell';second.guitar[0]='1:9';}
          else second.tone='swell';
        }else{
          phrase(second,Array(4).fill([7,9,10,12][n%4]).concat(Array(4).fill([9,10,12,10][n%4])));
        }
      }else if(verse){
        // Two-bar answers, with space for the descending picked part.
        phrase(second,[[7,null,7,null,7,null,5,null],
          [10,null,10,null,9,null,7,null],[9,null,9,null,10,null,9,null],
          [5,null,5,null,9,null,null,null]][n%4]);
      }else if(!final)phrase(second,riff);
      else second.guitar[0]='3:7';
    }else if(n<4)b.guitar.fill('-');else if(intro)phrase(b,riff.map(x=>typeof x==='number'?x-7:x==='4:7'?7:null),4);
    const d=b.drums;for(const row of Object.values(d))row.fill(0);
    const starts=[0,4,8,12,20,28,44,52,60,76,84,100,108,116];
    if(intro){
      for(let j=0;j<32;j+=8)d.k[j]=-.86;
      if(n%2===0){
        for(const j of [0,4,8,12,16,20,24])d.T[j]=j%8?-.68:2;
        d.s[12]=-.58;d.s[24]=-.74;
      }else {d.c[0]=-.53;d.T[0]=-.54;d.T[16]=-.49;}
      if(n===11){d.k[24]=0;d.s[20]=d.s[24]=d.s[28]=2;}
      return;
    }
    if(starts.includes(n))d.c[0]=2;
    else if(!verse&&!bridge&&n%2===0)d.c[0]=-.65;
    if(final){d.k[0]=2;return;}
    for(const i of [0,8,16,24])d.k[i]=i%16?-.90:2;
    if(bridge&&n<84){
      if(n%4===3){d.s[16]=1;d.s[24]=2;d.t[28]=1;}
      return;
    }
    for(let i=0;i<32;i+=4){
      if(i===0&&d.c[0])continue;
      if(i===28&&n%2&&!bridge)d.o[i]=1;
      else d.h[i]=i%8?-.65:verse?-.78:-.95;
    }
    if(verse||bridge){
      d.s[12]=d.s[24]=2;
      if(n%2===1)d.s[28]=-.48;
    }else{
      d.s[8]=2;
      d.s[n%2===0?20:24]=2;
      if(n%2===1)d.s[12]=-.52;
    }
    if(starts.includes(n+1)){
      d.k[24]=0;d.s[20]=d.s[24]=2;d.t[26]=1;d.s[28]=2;d.o[28]=0;
    }
  }
  window.GuitarStudio={
    engine,prepareGuitar,arrange,makeKit,SOUNDS,clock,sections,sectionOptions,tabHTML,highlightTab,
    versions:()=>projects,
    score(p,lane=0){
      const out={sections:[],lines:[],events:[],total:p.bars.length*p.beats};
      for(const g of sections(p)){
        const sec={name:g.name,lines:[],strum:null};out.sections.push(sec);
        for(let i=g.start;i<g.end;i++){
          const start=i*p.beats,ln={segs:[],li:out.lines.length,si:out.sections.length-1,lyric:false,start,end:start+p.beats};
          const b=p.bars[i],a=part(b,lane),lyrics=cleanLyrics(b.lyrics,p.beats*TICKS);
          const textAt=new Map(lyrics.map(x=>[x.at,x.text]));
          const ticks=[...new Set([...a.chords.map(x=>x.at),...textAt.keys()])].sort((a,b)=>a-b);
          ln.lyric=lyrics.length>0;
          for(let j=0;j<ticks.length;j++){
            const at=ticks[j],c=atChord(a,at),beats=((ticks[j+1]??p.beats*TICKS)-at)/TICKS;
            const name=label(c),ev={start:start+at/TICKS,len:beats,chord:name,shape:frets(c),strum:null,strumStart:start,li:ln.li,i:out.events.length};
            ln.segs.push({chord:name,beats,text:textAt.get(at)||'',ev:ev.i});out.events.push(ev);
          }
          out.lines.push(ln);sec.lines.push(ln);
        }
      }
      return out;
    },

    open(){if(!initialized){initialized=true;ensureResolution();}render();},
    leave(){endDrag();if(initialized)stop(true);},
    course:{
      notes:NOTES.slice(), tuning:OPEN_MIDI.slice(), tones:Object.fromEntries(Object.entries(SOUNDS).map(([k,v])=>[k,v.name])),
      scale:(key,mode)=>copy(scaleChords(key,mode)), newProject, defaultBar,
      diagram(c){const shape=frets(c);return shape?diagramSVG(shape,56):'';},
      play:playCourseAudio,stop:stopCourseAudio,
      addProject(project){const p=sanitize(project);p.id=id();projects.push(p);switchProject(p);return storageOK;}
    }
  };
  window.addEventListener('pagehide',stopCourseAudio);
})();

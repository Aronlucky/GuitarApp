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
    nylon:{name:'Классика · нейлон',cut:2400,decay:1.1,drive:0},
    clean:{name:'Электро · чистый',cut:5200,decay:2.1,drive:0},
    bright:{name:'Электро · яркий',cut:9500,decay:1.8,drive:0,bright:true},
    chorus:{name:'Электро · хорус',cut:4700,decay:2.2,drive:0,chorus:true},
    crunch:{name:'Электро · crunch',cut:3600,decay:2.4,drive:7},
    drive:{name:'Электро · overdrive',cut:2700,decay:2.7,drive:22},
    hall:{name:'Электро · хорус + зал',cut:6900,decay:2.6,drive:1.55,space:true},
    boost:{name:'Электро · бустер + зал',cut:5600,decay:2.5,drive:2.75,space:true},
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
  const newProject = (title='Новая песня')=>({id:id(),title,bpm:100,beats:4,key:0,mode:'major',tone:'acoustic',tracks:[trackInfo()],softRepeat:false,liveFeel:true,vol:{guitar:75,drums:55,bass:45},enabled:{guitar:true,drums:true,bass:false},bars:[defaultBar()]});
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
      return bar;
    }
    q.bars=p.bars.map(b=>{
      const bar=cleanPart(b);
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
    if(transport.running||transport.loading)stop(false);
    else stopPreview();
    undo.push(copy(current)); if(undo.length>40)undo.shift(); redo=[];
    fn(); selected=bound(selected,0,current.bars.length-1);picked=bound(picked,0,current.beats*8-1);
    ensureResolution();persist();render();
  }
  function restore(from,to){
    if(!from.length)return;stop(false);to.push(copy(current));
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
  function chooseBar(i){selected=i;picked=0;ensureResolution();render();}
  function setChord(c){mutate(()=>{const b=bar();b.chords=b.chords.filter(x=>x.at!==picked);b.chords.push({at:picked,c:copy(c)});b.chords.sort((a,b)=>a.at-b.at);});if(c)preview(c);}
  function addBar(c){
    if(current.bars.length>=MAX){toast('Максимум 256 тактов');return;}
    mutate(()=>{const next=copy(whole());part(next).chords=[{at:0,c:c===undefined?copy(atChord(bar(),0)):copy(c)}];current.bars.splice(selected+1,0,next);selected++;picked=0;});
  }
  function duplicateBar(){if(current.bars.length>=MAX)return;mutate(()=>{current.bars.splice(selected+1,0,copy(whole()));selected++;picked=0;});}
  function moveBar(d){const j=selected+d;if(j<0||j>=current.bars.length)return;mutate(()=>{[current.bars[selected],current.bars[j]]=[current.bars[j],current.bars[selected]];selected=j;});}
  function changeMeter(n){if(n===current.beats)return;mutate(()=>{current.beats=n;const len=n*8;for(const main of current.bars){for(const b of [main,...main.parts||[]]){b.chords=b.chords.filter(x=>x.at<len);b.guitar=Array.from({length:len},(_,i)=>b.guitar[i]||'-');}const b=main;for(const [k] of DRUMS)b.drums[k]=Array.from({length:len},(_,i)=>b.drums[k][i]||0);}});}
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
  function switchProject(p){stop(true);current=p;lane=selected=picked=0;undo=[];redo=[];ensureResolution();persist();render();}
  function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  const filename=()=>current.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim()||'song';
  function option(v,txt,sel){return `<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(txt)}</option>`;}
  const btn=(action,txt,extra='')=>`<button type="button" class="st-btn ${extra}" data-act="${action}">${txt}</button>`;
  const countLabel=t=>t%8===0?String(1+Math.floor(t/8)):t%8===4?'&':t%8===2?'e':t%8===6?'a':'·';
  function timelineHTML(){
    return current.bars.map((main,i)=>{const b=part(main);
      const segments=b.chords.map((x,j)=>`<span style="flex:${(b.chords[j+1]?.at??current.beats*8)-x.at}" title="${esc(label(x.c))}">${esc(label(x.c))}</span>`).join('');
      return `<button class="st-bar ${i===selected?'selected':''}" data-bar="${i}" aria-pressed="${i===selected}" aria-label="Такт ${i+1}: ${esc(b.chords.map(x=>label(x.c)).join(', '))}"><span class="st-bar-top"><b>Такт ${i+1}</b><span>${b.tone?SOUNDS[b.tone].name.split(' · ').pop():b.chords.length+' акк.'}</span></span><span class="st-bar-segments">${segments}</span><span class="st-bar-rhythm" aria-hidden="true">${b.guitar.map((v,j)=>j%2===0||v!=='-'?`<i class="${v!=='-'?'hit':''}"></i>`:'').join('')}</span></button>`;
    }).join('')+`<button class="st-addbar" data-act="add"><strong>+</strong>Такт</button>`;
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
    const oldScroll=$s('.st-bars')?.scrollLeft||0, gridScroll=$s('.st-scroll')?.scrollLeft||0;
    const b=bar(),c=atChord(b,picked),shape=frets(c),total=current.bars.length*current.beats*60/current.bpm;
    root.innerHTML=`
      <div class="st-hero"><div><div class="st-kicker">Guitar Studio</div><h2>Студия песен</h2><div class="muted">Соберите гармонию, придумайте ритм и услышите свою идею.</div></div><div class="st-row">${btn('new','＋ Новый проект')}${btn('import','Импорт JSON')}${btn('export','Экспорт JSON')}${btn('wav','↓ WAV')}</div><input type="file" id="st-import" accept=".json,application/json" class="st-file-input"></div>
      <div class="st-course-entry"><div><strong>🎼 Научиться сочинять музыку</strong><div class="st-small">Интерактивный курс для начинающих: от первых аккордов до своей песни.</div></div>${btn('course','Открыть курс →','primary')}</div>
      <div class="st-panel">
        <div class="st-fields">
          <label class="st-field st-grow">Название<input id="st-title" type="text" maxlength="100" value="${esc(current.title)}"></label>
          <label class="st-field st-grow">Мои проекты<select id="st-project">${projects.map(p=>option(p.id,p.title,current.id)).join('')}</select></label>
          <label class="st-field">Темп · BPM<input id="st-bpm" type="number" min="30" max="260" value="${current.bpm}"></label>
          <label class="st-field">Размер<select id="st-meter">${[1,2,3,4,5,6,7,8,9,10,11,12].map(v=>option(v,v+'/4',current.beats)).join('')}</select></label>
          ${btn('save','Сохранить','primary')}
        </div>
        <div class="st-transport"><button class="st-btn primary st-play" data-act="play" id="st-play">${transport.running?'Ⅱ Пауза':'▶ Играть'}</button>${btn('stop','■ Стоп')}${btn('from','▶ С такта')}${btn('loop','↻ Цикл',looping?'selected':'')}${btn('undo','↶ Отмена')}${btn('redo','↷ Повтор')}<span class="st-time" id="st-time">0:00 / ${fmtTime(total)}</span><span class="st-save-status" id="st-status">${storageOK?'● Сохранено на устройстве':'Ошибка сохранения'}</span></div>
        <div class="st-progress" role="progressbar" aria-label="Позиция воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="st-progress"></i></div>
      </div>
      <div class="st-panel st-timeline"><div class="st-head"><div><h3>1 · Таймлайн</h3><div class="st-small">${current.bars.length} такт(ов) · ${fmtTime(total)} · выберите такт для редактирования</div></div><div class="st-row">${btn('duplicate','Дублировать')}${btn('left','←')}${btn('right','→')}${btn('delete','Удалить такт','danger')}</div></div><div class="st-bars">${timelineHTML()}</div></div>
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
          <div class="st-panel"><h3>4 · Звук и микшер</h3><label class="st-field" style="margin-top:10px">Основной звук · гитара ${lane+1}<select id="st-tone">${Object.entries(SOUNDS).map(([k,v])=>option(k,v.name,tr.tone)).join('')}</select></label><p class="st-small" id="st-sample-status" role="status"></p><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-soft-repeat" ${current.softRepeat?'checked':''}> Мягкий повтор быстрых ударов</label><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-live-feel" ${current.liveFeel?'checked':''}> Живой бой (${['acoustic','nylon'].includes(tr.tone)?'лёгкие записи':'мягкая атака'})</label><div class="st-mixer">${[['guitar','Все гитары'],['drums','Ударные'],['bass','Авто-бас']].map(([k,n])=>`<div class="st-mix-row"><label><input type="checkbox" data-enabled="${k}" ${current.enabled[k]?'checked':''}>${n}</label><input type="range" min="0" max="100" value="${current.vol[k]}" data-volume="${k}" aria-label="Громкость: ${n}"><span>${current.vol[k]}%</span></div>`).join('')}</div><p class="st-help">Авто-бас играет основной тон аккорда на каждой четверти. Гитара звучит на основе записей реальных струн. Если запись недоступна, включается синтезатор.</p></div>
        </div>
        <div class="st-panel"><div class="st-head"><div><h3>3 · Партии такта ${selected+1}</h3><div class="st-small">Бой, перебор и ударные на одной сетке</div></div><label class="st-field">Сетка<select id="st-resolution">${[4,8,16,32].map(n=>option(n,'1/'+n,resolution)).join('')}</select></label></div>
          <div class="st-tools">${current.tracks.map((x,i)=>'<button class="st-btn '+(i===lane?'selected':'')+'" data-lane="'+i+'">Гитара '+(i+1)+(x.on?'':' · выкл')+'</button>').join('')}
            ${current.tracks.length<4?btn('layer','＋ Гитара'):''}${lane?btn('drop','Удалить дорожку'):''}</div>
          <div class="st-fields">
            <label class="st-field st-grow">Звук в такте ${selected+1}<select id="barTone">${option('','Основной · '+SOUNDS[tr.tone].name,b.tone||'')}${Object.entries(SOUNDS).map(([k,v])=>option(k,v.name,b.tone)).join('')}</select></label>
            <label class="st-field">Уровень, %<input type="number" id="level" min="0" max="100" value="${tr.level}"></label>
            <label class="st-field">Панорама −100…100<input type="number" id="pan" min="-100" max="100" value="${tr.pan}"></label>
            <label><input type="checkbox" id="audible" ${tr.on?'checked':''}> Слышно</label>
          </div>
          <p class="st-help">У каждой гитары свои аккорды, ритм и звук. Барабаны общие. Для мелодии выберите номер струны и лад. Запись 3:7 означает седьмой лад третьей струны.</p>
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
    $s('.st-bars').scrollLeft=oldScroll;$s('.st-scroll').scrollLeft=gridScroll;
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
    const bank=window.GuitarSamples;if(!bank||!p.enabled.guitar)return null;
    const planned=[];
    function request(c,a,tone){
      for(const q of guitarNotes(c,a)){
        planned.push({...q,tone});
        if(q.art!=='accent'&&['nylon','acoustic'].includes(tone))planned.push({...q,tone,art:'soft-strum'});
      }
    }
    if(previewChord)request(previewChord,'D',p.tone);
    else for(const b of p.bars)for(let l=0;l<(p.tracks?.length||1);l++){
      const a=part(b,l);for(let i=0;i<a.guitar.length;i++)if(a.guitar[i]!=='-')request(atChord(a,i),a.guitar[i],toneAt(p,b,l));
    }
    return bank.prepare(ac,planned);
  }
  function reportGuitar(samples){
    if(!samples?.requested)return;
    const n=samples.size,total=samples.requested;
    const e=$s('#st-sample-status');
    if(e)e.textContent=n===total?`Реальные записи: ${n}/${total} загружены`:n>0?`Записи: ${n}/${total} · остальные ноты — синтез`:'Записи недоступны · включён запасной синтез';
  }
  // Isolated guitar/drum/bass engine, shared by real-time and offline rendering.
  // Several takes per instrument, rendered once per context. Membrane modes,
  // stick transient, snare wires and a diffuse room tail share one envelope.
  const kits=new WeakMap();
  function makeKit(ac,dest,track){
    if(!kits.has(ac))kits.set(ac,new Map());
    const bank=kits.get(ac),count={};let hat;
    function take(k,n){
      const id=k+n;if(bank.has(id))return bank.get(id);
      const sr=ac.sampleRate,len=({k:.5,s:.52,h:.145,o:.66,c:2.1,t:.69,T:.85,tb:.22})[k]||.25;
      const b=ac.createBuffer(1,Math.ceil(sr*len),sr),a=b.getChannelData(0);
      const f=({k:53,s:186,t:131,T:83})[k]*(.99+n*.007),tau=2*Math.PI;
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
          if(sn)y+=((r-mid)*.47+(low-slow)*.38)*(1-Math.exp(-t*750))*Math.exp(-16*t);
        }else{
          let metal=0;for(const m of modes)metal+=Math.sin(t*m);
          y=((r-low)*.57+(low-mid)*.19+metal*.023)*(k==='c'?1.1:.73)*(.62*Math.exp(-t*5/len)+.38*Math.exp(-t*92));
        }
        a[i]=y*Math.min(1,t*1200,(len-t)*32);
      }
      for(const ms of [13,23,37,53]){const d=Math.round(sr*ms/1000);for(let i=d;i<a.length;i++)a[i]+=.087*a[i-d];}
      bank.set(id,b);return b;
    }
    return (k,t,v=1)=>{
      if(k!=='k')t+=.001+Math.random()*.003;
      const n=count[k]=((count[k]??-1)+1)%4;
      const src=ac.createBufferSource(),g=ac.createGain();src.buffer=take(k,n);
      src.playbackRate.value=.992+Math.random()*.016;
      g.gain.value=v*(.94+.10*Math.random())*(k==='h'&&n%2?.74:1);
      if(k==='h'||k==='o'){if(hat)hat.gain.setTargetAtTime(0,t,.007);hat=g;}
      src.connect(g);g.connect(dest);track(src,t,t+src.buffer.duration*1.03);
    };
  }

  function engine(context,project,destination=context.destination,samples=null){
    const ac=context,master=ac.createGain(),compressor=ac.createDynamicsCompressor();master.gain.value=.75;compressor.threshold.value=-15;compressor.ratio.value=5;master.connect(compressor);compressor.connect(destination);
    const buses={};for(const k in project.vol){const g=ac.createGain();g.gain.value=project.enabled[k]?project.vol[k]/100:0;g.connect(master);buses[k]=g;}
    const sources=new Set(),chains=new Map(),states=(project.tracks||[trackInfo(project.tone)]).map(tr=>{
      const pan=ac.createStereoPanner(),gain=ac.createGain();pan.pan.value=tr.pan/100;gain.gain.value=tr.on?tr.level/85:0;
      gain.connect(pan);pan.connect(buses.guitar);
      return {gain,voice:Array(6).fill(null),last:null,count:0};
    });
    let impulse,hall;
    function chain(key,dest){
    const tone=SOUNDS[key],filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=tone.cut;filter.Q.value=.65;
    let input=filter;
    if(tone.drive){const sh=ac.createWaveShaper(),curve=new Float32Array(2048),norm=Math.tanh(tone.drive);for(let i=0;i<curve.length;i++)curve[i]=Math.tanh((2*i/(curve.length-1)-1)*tone.drive)/norm;sh.curve=curve;sh.oversample='2x';sh.connect(filter);input=sh;}
    filter.connect(dest);
    if(tone.space){
      const delay=ac.createDelay(.05),lfo=ac.createOscillator(),depth=ac.createGain(),mix=ac.createGain();
      lfo.frequency.value=.79;depth.gain.value=.0018;delay.delayTime.value=.019;mix.gain.value=.34;
      lfo.connect(depth);depth.connect(delay.delayTime);filter.connect(delay);delay.connect(mix);mix.connect(dest);lfo.start();sources.add(lfo);
      if(!impulse){
        impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*2.35),ac.sampleRate);
        for(let c=0;c<2;c++){const a=impulse.getChannelData(c);let z=0;
          for(let i=0;i<a.length;i++){const t=i/ac.sampleRate;z=.68*z+.32*(Math.random()*2-1);a[i]=t<.026?0:z*Math.exp(-3.1*t);}}
      }
      if(!hall){
        hall=ac.createConvolver();const wet=ac.createGain();hall.buffer=impulse;wet.gain.value=.28;
        hall.connect(wet);wet.connect(buses.guitar);
      }
      if(!dest.hallSend){const send=ac.createGain();send.gain.value=dest.gain.value*.93;filter.connect(send);send.connect(hall);dest.hallSend=send;}else filter.connect(dest.hallSend);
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
      const soft=old?.m===m&&elapsed<.185&&art!=='accent'&&!short;
      const electricLight=recorded&&sampleArt==='soft-strum'&&!['acoustic','nylon'].includes(key);
      if(old)release(old,t,soft?.009:.005);
      src.detune.value=(Math.random()-.5)*(project.liveFeel?5:2);
      if(recorded){
        src.buffer=recorded.buffer;src.playbackRate.value=recorded.rate;
        // Natural decay from the recording; fade out only at the end or on a muted attack.
        if(!short&&key!=='muted')dur=Math.min(3.8,src.buffer.duration/recorded.rate);
        const amp=v*1.22*(.94+Math.random()*.12)*(soft?(project.softRepeat?.78:.92):1),attack=soft?Math.min(project.softRepeat?.012:.006,dur*.25):electricLight?Math.min(.005,dur*.25):.0015;
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+attack);
        const fade=Math.min(.075,dur*.65);
        g.gain.setValueAtTime(amp,t+Math.max(.002,attack,dur-fade));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      }else{
        src.buffer=pluckBuffer(m);const hz=440*2**((m-69)/12);
        src.playbackRate.value=hz*(Math.max(2,Math.round(ac.sampleRate/hz-.5))+.5)/ac.sampleRate;
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      }
      src.connect(g);
      if(electricLight){
        // The compact electric bank has no separate velocity takes. Model
        // only the muted transient, keeping the actual recording and pitch.
        const colour=ac.createBiquadFilter();colour.type='lowpass';colour.Q.value=.55;
        const ceiling=Math.min(14000,(ac.sampleRate||44100)*.45);
        const start=Math.min(ceiling,Math.max(1400,tone.cut*.68));
        colour.frequency.setValueAtTime(start,t);colour.frequency.linearRampToValueAtTime(ceiling,t+.045);
        g.connect(colour);colour.connect(input);
      }else g.connect(input);
      const skip=soft&&recorded?Math.random()*.0035:0;
      track(src,t,t+dur+.02,skip);voice[s]={g,m,at:t,src,end:t+dur};
      if(tone.chorus){const second=ac.createBufferSource(),wet=ac.createGain();voice[s].second=second;second.buffer=src.buffer;second.playbackRate.value=src.playbackRate.value;second.detune.value=8;wet.gain.value=.23;second.connect(wet);wet.connect(g);track(second,t+.012,t+dur+.02);}
    }
    function release(v,t,fade){
      if(v.end<=t)return;
      const a=v.g.gain;
      if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);else a.cancelScheduledValues(t);
      a.setTargetAtTime(0,t,fade);
      for(const src of [v.src,v.second])if(src)src.stop(Math.min(v.end+.01,t+fade*6));
    }
    function guitar(c,action,t,l=0,sound=project.tone){
      const state=states[l],notes=guitarNotes(c,action);
      if(!notes.length)return;
      key=sound;tone=SOUNDS[key];voice=state.voice;
      const id=l+':'+key;
      if(!chains.has(id))chains.set(id,chain(key,state.gain));
      input=chains.get(id);
      const delta=t-(state.last??-10),fast=delta<.19,up=/[Uu]/.test(action),accent=/[du]/.test(action);
      const strum=/[DUdux]/.test(action),mute=action==='x';
      state.last=t;state.count=fast?state.count+1:0;
      const weak=!accent&&!mute&&(up||fast&&state.count%2===1);
      const live=project.liveFeel,spread=live?.91+Math.random()*.18:1;
      const span=Math.min(up?.028:.045,delta*.31,60/project.bpm/8*.72)*spread;
      if(up&&notes.length>4)notes.length=fast?3:4;
      if(fast&&live&&action==='D'&&notes.length>4&&state.count%4===3)notes.shift();
      const amp=(mute?.095:accent?.223:strum?.158:.295)*(weak?(live?.76:.87):1);
      notes.forEach(({s,m,art},i)=>{
        const x=i/Math.max(1,notes.length-1);
        const offset=strum?span*x**(up?1.18:.88):0;
        note(s,m,t+offset,amp*(1-x*.24),mute,art,weak?'soft-strum':art);
      });
    }
    const kit=makeKit(ac,buses.drums,track);
    function drum(k,t,velocity){kit(k,t,velocity<0?-velocity:velocity===2?1:.69);}
    function bass(c,t){if(!c)return;const m=28+pc(c.root-4),src=ac.createOscillator(),g=ac.createGain();src.type='triangle';
      const hz=440*2**((m-69)/12),dur=Math.min(.8,60/project.bpm*.96);
      src.frequency.setValueAtTime(hz*1.024,t);src.frequency.exponentialRampToValueAtTime(hz,t+.028);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.32,t+.006);
      g.gain.exponentialRampToValueAtTime(.13,t+dur*.78);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      src.connect(g);g.connect(buses.bass);track(src,t,t+dur+.01);}
    function tick(i,t,strings=true,drums=true,bassOn=true){
      const len=project.beats*8,b=project.bars[Math.floor(i/len)],j=i%len;if(!b)return;
      if(strings&&project.enabled.guitar)states.forEach((state,l)=>{
        const a=part(b,l),c=atChord(a,j),sound=toneAt(project,b,l);
        const sig=(c?.f?.join(',')||c?.name||'rest')+':'+sound;
        if(state.sig!==sig){state.voice.forEach(v=>{if(v)release(v,t,.008);});state.voice.fill(null);state.sig=sig;}
        if(a.guitar[j]!=='-'&&project.tracks?.[l]?.on!==false)guitar(c,a.guitar[j],t+l*.003,l,sound);
      });
      if(drums&&project.enabled.drums)for(const [k] of DRUMS)if(b.drums[k][j])drum(k,t,b.drums[k][j]);
      if(bassOn&&project.enabled.bass&&j%8===0)bass(atChord(b,j),t);
    }
    function stopEngine(){const now=ac.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.009);for(const s of sources){try{s.stop(now+.04)}catch{}}setTimeout(()=>{master.disconnect();compressor.disconnect();},90);}
    return {tick,guitar,drum,buses,stop:stopEngine};
  }
  let audio=null,previewEngine=null,previewTimer=0,previewToken=0,playToken=0;
  const transport={running:false,loading:false,cursor:0,next:0,start:0,startTick:0,timer:0,raf:0,engine:null};
  const durationTick=()=>60/current.bpm/8;
  function audioContext(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Этот браузер не поддерживает Web Audio.');if(!audio)audio=new C();if(audio.state==='suspended')audio.resume();return audio;}
  function stopPreview(){previewToken++;clearTimeout(previewTimer);if(previewEngine){previewEngine.stop();previewEngine=null;}}
  async function preview(c){if(transport.running||transport.loading||!c)return;let token;
    try{stopPreview();token=previewToken;const ac=audioContext(),p=copy(current);p.tone=toneAt(p,p.bars[selected],lane);p.tracks=[trackInfo(p.tone)];p.enabled.guitar=true;p.vol.guitar=Math.max(55,p.vol.guitar);
      const samples=await prepareGuitar(ac,p,c);if(token!==previewToken)return;
      reportGuitar(samples);previewEngine=engine(ac,p,ac.destination,samples);previewEngine.guitar(c,'D',ac.currentTime+.045);previewTimer=setTimeout(stopPreview,2600);
    }catch(e){if(token===previewToken)toast(e.message);}
  }
  function updateTransport(){
    if(!$s('#st-time'))return;const t=transport,len=current.bars.length*current.beats*8,unit=durationTick();
    if(t.running&&audio){const elapsed=Math.max(0,(audio.currentTime-t.start)/unit);t.cursor=looping?(t.startTick+elapsed)%len:Math.min(len,t.startTick+elapsed);}
    const v=bound(t.cursor/len,0,1),barIndex=Math.min(current.bars.length-1,Math.floor(t.cursor/(current.beats*8))),tick=Math.floor(t.cursor%(current.beats*8)/step())*step();
    $s('#st-time').textContent=fmtTime(t.cursor*unit)+' / '+fmtTime(len*unit);$s('#st-progress').style.width=(v*100)+'%';$s('.st-progress').setAttribute('aria-valuenow',Math.round(v*100));
    $s('#st-play').textContent=t.loading?'… Загрузка звука':t.running?'Ⅱ Пауза':'▶ Играть';
    all('[data-bar]').forEach(e=>e.classList.toggle('playing',t.running&&Number(e.dataset.bar)===barIndex));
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
      const unit=durationTick(),schedule=()=>{if(!t.running)return;t.next=Math.max(t.next,Math.floor((ac.currentTime-t.start)/unit));while(t.start+t.next*unit<ac.currentTime+.13){const j=t.startTick+t.next;if(!looping&&j>=len)break;const time=t.start+t.next*unit;if(time>=ac.currentTime-.015)t.engine.tick(j%len,Math.max(ac.currentTime,time));t.next++;}};
      const frame=()=>{if(!t.running)return;updateTransport();if(!looping&&audio.currentTime>=t.start+(len-t.startTick)*unit+.10){stop(false);t.cursor=len;updateTransport();return;}t.raf=requestAnimationFrame(frame);};
      schedule();t.timer=setInterval(schedule,25);frame();
    }catch(e){if(token===playToken){stop();toast(e.message);}}
  }
  let exporting=false;
  async function exportWav(){
    if(exporting)return;const p=copy(current),seconds=p.bars.length*p.beats*60/p.bpm;
    if(seconds>300){toast('Экспорт WAV ограничен 5 минутами. JSON сохраняется без этого ограничения.');return;}
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){toast('Экспорт WAV не поддерживается браузером');return;}
    exporting=true;stop(false);toast('Подготавливаем WAV…');
    try{const sr=44100,ac=new Offline(2,Math.ceil((seconds+4)*sr),sr),recordings=await prepareGuitar(ac,p),e=engine(ac,p,ac.destination,recordings),unit=60/p.bpm/8;
      // Schedule in short windows so the offline graph does not run thousands
      // of future sources for every 128-sample rendering quantum.
      let cursor=0;
      const schedule=until=>{while(cursor<p.bars.length*p.beats*8&&cursor*unit<until){e.tick(cursor,cursor*unit);cursor++;}};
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
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.lane!==undefined){lane=+b.dataset.lane;ensureResolution();render();return;}
    if(b.dataset.bar!==undefined){chooseBar(+b.dataset.bar);return;}
    if(b.dataset.palette){palette=b.dataset.palette;chromatic=current.key;render();return;}
    if(b.dataset.tool){tool=b.dataset.tool;all('[data-tool]').forEach(x=>{x.classList.toggle('selected',x.dataset.tool===tool);x.setAttribute('aria-pressed',x.dataset.tool===tool);});return;}
    if(b.dataset.chord){const [r,k]=b.dataset.chord.split(':');setChord({root:+r,kind:k,name:b.dataset.name});return;}
    if(b.dataset.cell){const t=+b.dataset.tick;if(b.dataset.cell==='chord'){picked=t;render();return;}
      if(b.dataset.cell==='guitar'){const v=fret!==''&&/^[1-6]$/.test(tool)?tool+':'+fret:tool;mutate(()=>bar().guitar[t]=bar().guitar[t]===v?'-':v);}
      else{mutate(()=>whole().drums[b.dataset.drum][t]=(Math.max(1*(whole().drums[b.dataset.drum][t]<0),whole().drums[b.dataset.drum][t])+1)%3);}return;}
    const a=b.dataset.act;
    if(a==='layer'&&current.tracks.length<4)mutate(()=>{
      current.tracks.push(trackInfo('clean'));
      for(const b of current.bars)(b.parts??=[]).push({chords:copy(part(b).chords),guitar:Array(current.beats*8).fill('-')});
      lane=current.tracks.length-1;
    });
    else if(a==='drop'&&lane)mutate(()=>{current.tracks.splice(lane,1);for(const b of current.bars)b.parts.splice(lane-1,1);lane--;});
    else if(a==='course'){history.replaceState({v:'course'},'');show('course');}
    else if(a==='play'){transport.running||transport.loading?stop(false):play();}
    else if(a==='stop')stop(true);
    else if(a==='from')play(selected*current.beats*8+picked);
    else if(a==='loop'){if(transport.running||transport.loading)stop(false);looping=!looping;render();}
    else if(a==='save'){persist();toast(storageOK?'Композиция сохранена':'Сохранение не удалось — экспортируйте JSON');}
    else if(a==='new'){const p=newProject();projects.push(p);switchProject(p);}
    else if(a==='import')$s('#st-import').click();
    else if(a==='export')download(JSON.stringify({format:'guitar-studio',version:1,project:current},null,2),filename()+'.json','application/json');
    else if(a==='wav')exportWav();
    else if(a==='undo')restore(undo,redo);
    else if(a==='redo')restore(redo,undo);
    else if(a==='add')addBar();
    else if(a==='duplicate')duplicateBar();
    else if(a==='left')moveBar(-1);
    else if(a==='right')moveBar(1);
    else if(a==='delete'&&current.bars.length>1)mutate(()=>{current.bars.splice(selected,1);picked=0;});
    else if(a==='preview')preview(atChord(bar(),picked));
    else if(a==='appendchord')addBar(atChord(bar(),picked));
    else if(a==='rest')setChord(null);
    else if(a==='removechord')mutate(()=>{bar().chords=bar().chords.filter(x=>x.at!==picked);if(picked===0)bar().chords.unshift({at:0,c:null});});
    else if(a==='applyrhythm')mutate(()=>{const src=copy(bar());for(const b of current.bars){part(b).guitar=copy(src.guitar);b.drums=copy(whole().drums);}});
    else if(a==='clear')mutate(()=>{bar().guitar.fill('-');for(const [k] of DRUMS)whole().drums[k].fill(0);});
  });
  root.addEventListener('change',async e=>{
    const el=e.target,v=el.value;
    if(el.id==='st-title'){const title=v.trim().slice(0,100)||'Без названия';if(title!==current.title){undo.push(copy(current));if(undo.length>40)undo.shift();redo=[];current.title=title;$s('#st-project').selectedOptions[0].textContent=title;$s('[data-act=undo]').disabled=false;$s('[data-act=redo]').disabled=true;}el.value=title;persist();}
    else if(el.id==='st-project'){const p=projects.find(p=>p.id===v);if(p)switchProject(p);}
    else if(el.id==='st-bpm')mutate(()=>current.bpm=bound(Math.round(+v||100),30,260));
    else if(el.id==='st-meter')changeMeter(+v);
    else if(el.id==='st-key')mutate(()=>{current.key=+v;chromatic=+v;});
    else if(el.id==='st-mode')mutate(()=>current.mode=v);
    else if(el.id==='fret')fret=v;
    else if(el.id==='audible')mutate(()=>current.tracks[lane].on=el.checked);
    else if(el.id==='level'||el.id==='pan')mutate(()=>current.tracks[lane][el.id]=bound(+v,el.id==='pan'?-100:0,100));
    else if(el.id==='barTone')mutate(()=>bar().tone=v);
    else if(el.id==='st-tone'){mutate(()=>{current.tracks[lane].tone=v;if(!lane)current.tone=v;});preview(atChord(bar(),picked));}
    else if(el.id==='st-soft-repeat'){mutate(()=>current.softRepeat=el.checked);}
    else if(el.id==='st-live-feel'){mutate(()=>current.liveFeel=el.checked);}
    else if(el.id==='st-resolution'){resolution=+v;ensureResolution();if(resolution!==+v)toast('Есть ноты между шагами: сохранена подробная сетка');render();}
    else if(el.id==='st-chromatic'){chromatic=+v;$s('#st-chords').innerHTML=paletteHTML();}
    else if(el.id==='st-gpreset'&&v)guitarPreset(v);
    else if(el.id==='st-dpreset'&&v)drumPreset(v);
    else if(el.dataset.enabled)mutate(()=>current.enabled[el.dataset.enabled]=el.checked);
    else if(el.dataset.volume)mutate(()=>current.vol[el.dataset.volume]=+v);
    else if(el.id==='st-import'){const f=el.files[0];if(!f)return;try{if(f.size>4e6)throw Error('Файл слишком большой');const data=JSON.parse(await f.text()),p=sanitize(data.project||data);p.id=id();projects.push(p);switchProject(p);toast('Проект загружен');}catch(err){toast('Ошибка импорта: '+err.message);}finally{el.value='';}}
  });
  root.addEventListener('input',e=>{if(e.target.dataset.volume)e.target.nextElementSibling.textContent=e.target.value+'%';});
  // Save title even when the page is closed before focus leaves the input.
  window.addEventListener('pagehide',()=>{const title=$s('#st-title');if(title)current.title=title.value.trim().slice(0,100)||'Без названия';persist();stop(true);});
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
    const witness=song.id==='witness'&&song.ver>=3&&parsed.total===468&&song.bpb===4&&choice<0&&song.chart===(easy?DEFAULT_SONGS.find(s=>s.id==='witness').easy:DEFAULT_SONGS.find(s=>s.id==='witness')).chart;
    p.beats=song.bpb;p.bpm=song.bpm;p.liveFeel=true;p.tone=witness?'hall':'acoustic';
    p.tracks=[trackInfo(p.tone)];p.bars=[];
    if(witness){
      p.key=2;p.mode='minor';p.enabled.bass=true;p.vol={guitar:80,bass:54,drums:52};
      if(!easy){p.tracks[0].pan=-34;p.tracks.push({...trackInfo('hall'),level:66,pan:43});}
    }
    const tab=song.drumTab?parseDrumTab(song.drumTab):null;
    let pos=0;
    for(let n=0;n<Math.ceil(parsed.total/song.bpb);n++){
      const b=defaultBar(p.beats,null);b.chords=[];b.guitar.fill('-');b.parts=[];
      for(const row of Object.values(b.drums))row.fill(0);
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
      if(witness)score(b,n,easy);
    }
    for(const x of tab?.hits||[]){
      const j=Math.round(x.beat*8),row=p.bars[Math.floor(j/len)]?.drums[x.kind];
      if(row)row[j%len]=-x.vel;
    }
    return p;
  }
  function score(b,n,easy){
    const intro=n<12,verse=n>=28&&n<48||n>=60&&n<84,bridge=n>=84&&n<100;
    const chorus=n>=20&&n<28||n>=52&&n<60,final=n===116;
    const second={chords:copy(b.chords),guitar:Array(32).fill('-')};
    const phrase=(a,notes,string=3,step=4)=>{
      a.guitar.fill('-');notes.forEach((v,i)=>{if(v!=null)a.guitar[i*step]=typeof v==='string'?v:string+':'+v;});
    };
    const riff=[[7,7,9,9,10,10,12,12],[10,10,9,9,10,null,9,null],[9,9,10,10,9,9,10,10],[9,9,10,null,9,null,'4:7',null]][n%4];
    b.tone=bridge?'muted':intro||verse||final?'hall':'boost';
    if(!easy){
      b.parts.push(second);
      if(intro){
        phrase(b,riff);
        if(n%4===0)second.guitar[0]='4:0';
        if(n>=4&&n%4===2){second.chords=[{at:0,c:{root:5,name:'Fsus2 VIII',kind:'sus2',f:[-1,8,10,10,8,8]}}];second.guitar[0]='D';}
        if(n>=8){second.guitar[8]='D';second.guitar[16]='D';second.guitar[24]='D';}
      }else if(chorus){
        const i=(n-20)%8;
        phrase(second,i===7?['2:11','2:11','2:11','2:11','2:10','2:8','2:11','2:10']:
          [[7,7,'2:10',9,9,10,9,null],[7,7,'2:10',9,9,10,9,null],[10,10,10,9,9,9,7,7],[5,5,7,5,7,null,null,null]][i%4]);
      }else if(bridge){
        phrase(b,n%2?[5,5,5,5,3,2,3,'4:7']:['4:0',null,2,2,2,2,5,5]);
        if(n>=88)phrase(second,Array(4).fill([7,9,10,12][n%4]).concat(Array(4).fill([9,10,12,10][n%4])));
      }else if(verse){
        if(n%2===0)second.guitar[0]='D';
        if(n%4===3)second.guitar[16]='U';
      }else if(!final)phrase(second,riff);
      else second.guitar[0]='3:7';
    }else if(intro)phrase(b,riff.map(x=>typeof x==='number'?x-7:x==='4:7'?7:null),4);
    const d=b.drums;for(const row of Object.values(d))row.fill(0);
    const starts=[0,4,8,12,20,28,48,52,60,84,88,100,108,116];
    if(starts.includes(n))d.c[0]=2;
    if(final){d.k[0]=2;return;}
    for(let i=0;i<32;i+=4){
      if(i===0&&d.c[0])continue;
      if(i===28&&n%2&&!bridge)d.o[i]=1;
      else d.h[i]=i%8||verse?1:2;
    }
    for(const i of (verse?[0,12,16]:bridge?[0,16,20]:[0,8,16,24]))d.k[i]=i%16?1:2;
    d.s[8]=d.s[24]=2;
    if(n%4===3)d.k[20]=1;
    if(starts.includes(n+1)){
      d.s[20]=1;d.t[26]=2;d.T[28]=2;d.T[30]=1;d.o[28]=0;
    }
  }
  window.GuitarStudio={
    engine,prepareGuitar,arrange,makeKit,SOUNDS,
    versions:()=>projects,

    open(){if(!initialized){initialized=true;ensureResolution();}render();},
    leave(){if(initialized)stop(true);},
    course:{
      notes:NOTES.slice(), tones:Object.fromEntries(Object.entries(SOUNDS).map(([k,v])=>[k,v.name])),
      scale:(key,mode)=>copy(scaleChords(key,mode)), newProject, defaultBar,
      diagram(c){const shape=frets(c);return shape?diagramSVG(shape,56):'';},
      play:playCourseAudio,stop:stopCourseAudio,
      addProject(project){const p=sanitize(project);p.id=id();projects.push(p);switchProject(p);return storageOK;}
    }
  };
  window.addEventListener('pagehide',stopCourseAudio);
})();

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
  const KEY = 'ga.studio.v1', MAX = 128, TICKS = 8;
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
    muted:{name:'Электро · palm mute',cut:1700,decay:.18,drive:5}
  };
  const DRUMS = [['k','Бочка'],['s','Малый'],['h','Хэт'],['o','Откр. хэт'],['t','Том'],['T','Низ. том'],['c','Крэш']];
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
  const newProject = (title='Новая песня')=>({id:id(),title,bpm:100,beats:4,key:0,mode:'major',tone:'acoustic',softRepeat:false,liveFeel:false,vol:{guitar:75,drums:55,bass:45},enabled:{guitar:true,drums:true,bass:false},bars:[defaultBar()]});
  function cleanChord(c){
    if(!c||!Number.isInteger(c.root)||c.root<0||c.root>11||!Object.hasOwn(QUAL,c.kind))return null;
    // Names are reconstructed from valid spelling, never arbitrary markup.
    const n=String(c.name||'').match(/^[A-G](?:♯♯|♭♭|♯|♭)?/)?.[0];
    const validNote=n&&pc([0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])]+[...n.slice(1)].reduce((a,x)=>a+(x==='♯'?1:-1),0))===c.root;
    return chord(c.root,c.kind,validNote?n:NOTES[c.root]);
  }
  function sanitize(p){
    if(!p||!Array.isArray(p.bars)||!p.bars.length||p.bars.length>MAX)throw Error('Неверный формат проекта (1–128 тактов).');
    const q=newProject(String(p.title||'Без названия').slice(0,100));
    q.id=typeof p.id==='string'?p.id.slice(0,100):q.id;
    q.bpm=bound(Math.round(Number(p.bpm)||100),30,250);
    q.beats=[2,3,4,5,6].includes(p.beats)?p.beats:4;
    q.key=Number.isInteger(p.key)?pc(p.key):0;
    q.mode=Object.hasOwn(SCALES,p.mode)?p.mode:'major';
    q.tone=Object.hasOwn(SOUNDS,p.tone)?p.tone:'acoustic';
    q.softRepeat=p.softRepeat===true;
    q.liveFeel=typeof p.liveFeel==='boolean'?p.liveFeel:p.nylonFeel===true;
    for(const k in q.vol){q.vol[k]=bound(Number(p.vol?.[k]??q.vol[k])||0,0,100);q.enabled[k]=typeof p.enabled?.[k]==='boolean'?p.enabled[k]:q.enabled[k];}
    const len=q.beats*TICKS;
    q.bars=p.bars.map(b=>{
      const bar=defaultBar(q.beats,null), map=new Map([[0,null]]);
      if(Array.isArray(b?.chords))for(const x of b.chords){if(Number.isInteger(x?.at)&&x.at>=0&&x.at<len)map.set(x.at,cleanChord(x.c));}
      bar.chords=[...map].sort((a,b)=>a[0]-b[0]).map(([at,c])=>({at,c}));
      bar.guitar=Array.from({length:len},(_,i)=>validActions.has(b?.guitar?.[i])?b.guitar[i]:'-');
      for(const [k] of DRUMS)bar.drums[k]=Array.from({length:len},(_,i)=>[1,2].includes(b?.drums?.[k]?.[i])?b.drums[k][i]:0);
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
  const bar=()=>current.bars[selected];
  const atChord=(b,t)=>b.chords.reduce((c,x)=>x.at<=t?x.c:c,null);
  const step=()=>32/resolution;
  function ensureResolution(){
    const b=bar(), events=[picked,...b.chords.map(x=>x.at),...b.guitar.flatMap((v,i)=>v!=='-'?[i]:[]),...DRUMS.flatMap(([k])=>b.drums[k].flatMap((v,i)=>v?[i]:[]))];
    while(resolution<32&&events.some(i=>i%step()))resolution*=2;
  }
  function chooseBar(i){selected=i;picked=0;ensureResolution();render();}
  function setChord(c){mutate(()=>{const b=bar();b.chords=b.chords.filter(x=>x.at!==picked);b.chords.push({at:picked,c:copy(c)});b.chords.sort((a,b)=>a.at-b.at);});if(c)preview(c);}
  function addBar(c){
    if(current.bars.length>=MAX){toast('Максимум 128 тактов');return;}
    mutate(()=>{const next=copy(bar());next.chords=[{at:0,c:c===undefined?copy(atChord(bar(),0)):copy(c)}];current.bars.splice(selected+1,0,next);selected++;picked=0;});
  }
  function duplicateBar(){if(current.bars.length>=MAX)return;mutate(()=>{current.bars.splice(selected+1,0,copy(bar()));selected++;picked=0;});}
  function moveBar(d){const j=selected+d;if(j<0||j>=current.bars.length)return;mutate(()=>{[current.bars[selected],current.bars[j]]=[current.bars[j],current.bars[selected]];selected=j;});}
  function changeMeter(n){if(n===current.beats)return;mutate(()=>{current.beats=n;const len=n*8;for(const b of current.bars){b.chords=b.chords.filter(x=>x.at<len);b.guitar=Array.from({length:len},(_,i)=>b.guitar[i]||'-');for(const [k] of DRUMS)b.drums[k]=Array.from({length:len},(_,i)=>b.drums[k][i]||0);}});}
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
  function drumPreset(p){mutate(()=>{const b=bar(),len=current.beats*8;
    for(const [k] of DRUMS)b.drums[k]=Array(len).fill(0);
    if(p==='empty')return;
    for(let i=0;i<len;i+=p==='fast'?2:4)b.drums.h[i]=i%8===0?2:1;
    for(let i=0;i<current.beats;i++){if(p==='drive'||i%2===0)b.drums.k[i*8]=1;if(i%2===1)b.drums.s[i*8]=2;}
    if(p==='rock'&&len>=24)b.drums.k[20]=1;
  });}
  function switchProject(p){stop(true);current=p;selected=picked=0;undo=[];redo=[];ensureResolution();persist();render();}
  function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  const filename=()=>current.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim()||'song';
  function option(v,txt,sel){return `<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(txt)}</option>`;}
  const btn=(action,txt,extra='')=>`<button type="button" class="st-btn ${extra}" data-act="${action}">${txt}</button>`;
  const countLabel=t=>t%8===0?String(1+Math.floor(t/8)):t%8===4?'&':t%8===2?'e':t%8===6?'a':'·';
  function timelineHTML(){
    return current.bars.map((b,i)=>{
      const segments=b.chords.map((x,j)=>`<span style="flex:${(b.chords[j+1]?.at??current.beats*8)-x.at}" title="${esc(label(x.c))}">${esc(label(x.c))}</span>`).join('');
      return `<button class="st-bar ${i===selected?'selected':''}" data-bar="${i}" aria-pressed="${i===selected}" aria-label="Такт ${i+1}: ${esc(b.chords.map(x=>label(x.c)).join(', '))}"><span class="st-bar-top"><b>Такт ${i+1}</b><span>${b.chords.length} акк.</span></span><span class="st-bar-segments">${segments}</span><span class="st-bar-rhythm" aria-hidden="true">${b.guitar.map((v,j)=>j%2===0||v!=='-'?`<i class="${v!=='-'?'hit':''}"></i>`:'').join('')}</span></button>`;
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
    const title=type==='chord'?'Выбрать позицию '+countLabel(t):type==='guitar'?'Гитара: '+(TOOLS.find(x=>x[0]===value)?.[2]||'Пауза'):kind+' · '+(value===2?'Акцент':value?'Удар':'Пауза');
    const hit=type==='chord'?value!==undefined:type==='guitar'?value!=='-':!!value;
    const symbol=type==='chord'?(value===undefined?'·':label(value)):type==='guitar'?(TOOLS.find(x=>x[0]===value)?.[1]||'·'):value===2?'◆':value?'●':'·';
    return `<button class="st-cell ${type==='chord'?'chord-cell':type==='guitar'?'gtr':'drum'} ${hit?'hit':''} ${t%8===0?'beat':''} ${type==='chord'&&t===picked?'picked':''}" data-cell="${type}" data-tick="${t}" ${kind?'data-drum="'+kind+'"':''} title="${esc(title)}" aria-label="${esc(title)}, шаг ${t+1}">${esc(symbol)}</button>`;
  }
  function gridHTML(){
    const b=bar(),ticks=Array.from({length:current.beats*8/step()},(_,i)=>i*step());
    const row=(name,fn)=>`<span class="st-label">${name}</span>`+ticks.map(fn).join('');
    return `<div class="st-seq" style="--steps:${ticks.length}">${row('Счёт',t=>`<span class="st-count ${t%8===0?'beat':''}">${countLabel(t)}</span>`)}${row('Аккорд',t=>cell(t,'chord',b.chords.find(x=>x.at===t)?.c))}${row('Гитара',t=>cell(t,'guitar',b.guitar[t]))}${DRUMS.map(([k,n])=>row(n,t=>cell(t,'drum',b.drums[k][t],k))).join('')}</div>`;
  }
  let chromatic=0;
  function render(){
    const oldScroll=$s('.st-bars')?.scrollLeft||0, gridScroll=$s('.st-scroll')?.scrollLeft||0;
    const b=bar(),c=atChord(b,picked),shape=frets(c),total=current.bars.length*current.beats*60/current.bpm;
    root.innerHTML=`
      <div class="st-hero"><div><div class="st-kicker">Guitar Studio</div><h2>Студия песен</h2><div class="muted">Соберите гармонию, придумайте ритм и услышите свою идею.</div></div><div class="st-row">${btn('new','＋ Новый проект')}${btn('import','Импорт JSON')}${btn('export','Экспорт JSON')}${btn('wav','↓ WAV')}</div><input type="file" id="st-import" accept=".json,application/json" class="st-file-input"></div>
      <div class="st-course-entry"><div><strong>🎼 Научиться сочинять музыку</strong><div class="st-small">Интерактивный курс для начинающих: от первых аккордов до своей песни.</div></div>${btn('course','Открыть курс →','primary')}</div>
      <div class="st-panel">
        <div class="st-fields">
          <label class="st-field st-grow">Название<input id="st-title" type="text" maxlength="100" value="${esc(current.title)}"></label>
          <label class="st-field st-grow">Мои проекты<select id="st-project">${projects.map(p=>option(p.id,p.title,current.id)).join('')}</select></label>
          <label class="st-field">Темп · BPM<input id="st-bpm" type="number" min="30" max="250" value="${current.bpm}"></label>
          <label class="st-field">Размер<select id="st-meter">${[2,3,4,5,6].map(v=>option(v,v+'/4',current.beats)).join('')}</select></label>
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
          <div class="st-panel"><h3>4 · Звук и микшер</h3><label class="st-field" style="margin-top:10px">Гитара<select id="st-tone">${Object.entries(SOUNDS).map(([k,v])=>option(k,v.name,current.tone)).join('')}</select></label><p class="st-small" id="st-sample-status" role="status"></p><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-soft-repeat" ${current.softRepeat?'checked':''}> Мягкий повтор быстрых ударов (эксперимент)</label><label class="st-small" style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" id="st-live-feel" ${current.liveFeel?'checked':''}> Живой бой (${['acoustic','nylon'].includes(current.tone)?'лёгкие записи':'мягкая атака'})</label><div class="st-mixer">${[['guitar','Гитара'],['drums','Ударные'],['bass','Авто-бас']].map(([k,n])=>`<div class="st-mix-row"><label><input type="checkbox" data-enabled="${k}" ${current.enabled[k]?'checked':''}>${n}</label><input type="range" min="0" max="100" value="${current.vol[k]}" data-volume="${k}" aria-label="Громкость: ${n}"><span>${current.vol[k]}%</span></div>`).join('')}</div><p class="st-help">Авто-бас играет основной тон аккорда на каждой четверти. Гитара звучит на основе записей реальных струн. Если запись недоступна, включается синтезатор.</p></div>
        </div>
        <div class="st-panel"><div class="st-head"><div><h3>3 · Партии такта ${selected+1}</h3><div class="st-small">Бой, перебор и ударные на одной сетке</div></div><label class="st-field">Сетка<select id="st-resolution">${[4,8,16,32].map(n=>option(n,'1/'+n,resolution)).join('')}</select></label></div>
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
    let requests=[];
    if(previewChord)requests=guitarNotes(previewChord,'D');
    else for(const b of p.bars)for(let i=0;i<b.guitar.length;i++)if(b.guitar[i]!=='-')requests.push(...guitarNotes(atChord(b,i),b.guitar[i]));
    const planned=requests.map(q=>({...q,tone:p.tone}));
    if(p.liveFeel&&(p.tone==='nylon'||p.tone==='acoustic'))for(const q of requests)if(q.art==='strum')planned.push({...q,tone:p.tone,art:'soft-strum'});
    return bank.prepare(ac,planned);
  }
  function reportGuitar(samples){
    if(!samples?.requested)return;
    const n=samples.size,total=samples.requested;
    const e=$s('#st-sample-status');
    if(e)e.textContent=n===total?`Реальные записи: ${n}/${total} загружены`:n>0?`Записи: ${n}/${total} · остальные ноты — синтез`:'Записи недоступны · включён запасной синтез';
  }
  // Isolated guitar/drum/bass engine, shared by real-time and offline rendering.
  function engine(context,project,destination=context.destination,samples=null){
    const ac=context,master=ac.createGain(),compressor=ac.createDynamicsCompressor();master.gain.value=.75;compressor.threshold.value=-15;compressor.ratio.value=5;master.connect(compressor);compressor.connect(destination);
    const buses={};for(const k in project.vol){const g=ac.createGain();g.gain.value=project.enabled[k]?project.vol[k]/100:0;g.connect(master);buses[k]=g;}
    const tone=SOUNDS[project.tone],filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=tone.cut;filter.Q.value=.65;
    let input=filter;
    if(tone.drive){const sh=ac.createWaveShaper(),curve=new Float32Array(2048),norm=Math.tanh(tone.drive);for(let i=0;i<curve.length;i++)curve[i]=Math.tanh((2*i/(curve.length-1)-1)*tone.drive)/norm;sh.curve=curve;sh.oversample='2x';sh.connect(filter);input=sh;}
    filter.connect(buses.guitar);
    const voice=Array(6).fill(null),cache=new Map(),sources=new Set();
    const track=(s,t,end)=>{sources.add(s);s.onended=()=>sources.delete(s);s.start(t);s.stop(end);};
    function pluckBuffer(m){
      if(cache.has(m))return cache.get(m);
      const sr=ac.sampleRate,n=Math.max(2,Math.round(sr/(440*2**((m-69)/12))-.5)),len=Math.ceil(sr*3),b=ac.createBuffer(1,len,sr),out=b.getChannelData(0),ring=new Float32Array(n);
      for(let i=0;i<n;i++)ring[i]=Math.random()*2-1;
      let j=0;const damp=tone.bright?.998:.9965;
      for(let i=0;i<len;i++){const a=ring[j],next=(j+1)%n;ring[j]=(a+ring[next])*.5*damp;out[i]=a;j=next;}
      cache.set(m,b);return b;
    }
    function note(s,m,t,v,short=false,art='normal',sampleArt=art){
      const src=ac.createBufferSource(),g=ac.createGain();
      const recorded=window.GuitarSamples?.sample(project.tone,s,m,sampleArt,samples);
      let dur=short?.07:project.tone==='muted'?.15:tone.decay;
      const old=voice[s];
      // Optional alternative: soften only a rapid ordinary re-strike of the
      // same string/note. Do not change voicings, accents, rhythm or samples.
      const elapsed=old?t-old.at:Infinity;
      const soft=project.softRepeat===true&&recorded&&!short&&project.tone!=='muted'&&art==='strum'&&old?.m===m&&elapsed>0&&elapsed<=Math.max(.17,60/project.bpm*.28);
      const electricLight=!!recorded&&sampleArt==='soft-strum'&&project.tone!=='nylon'&&project.tone!=='acoustic';
      if(old){old.g.gain.cancelScheduledValues(t);old.g.gain.setTargetAtTime(0,t,.018);}
      if(recorded){
        src.buffer=recorded.buffer;src.playbackRate.value=recorded.rate;
        // Natural decay from the recording; fade out only at the end or on a muted attack.
        if(!short&&project.tone!=='muted')dur=Math.min(3.8,src.buffer.duration/recorded.rate);
        const amp=v*1.22*(.94+Math.random()*.12)*(soft?.88:1),attack=soft?Math.min(.012,dur*.25):electricLight?Math.min(.005,dur*.25):.0015;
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
      track(src,t,t+dur+.02);voice[s]={g,m,at:t};
      if(tone.chorus){const second=ac.createBufferSource(),wet=ac.createGain();second.buffer=src.buffer;second.playbackRate.value=src.playbackRate.value;second.detune.value=8;wet.gain.value=.23;second.connect(wet);wet.connect(g);track(second,t+.012,t+dur+.02);}
    }
    let lastLiveStroke=null;
    function guitar(c,action,t){
      const notes=guitarNotes(c,action);if(!notes.length)return;
      const strummed=/[DUdux]/.test(action),gap=Math.min(.013,60/project.bpm/8*.78/Math.max(1,notes.length-1));
      const vol=strummed?(action==='d'||action==='u'?.25:action==='x'?.09:.17):.34;
      // Preserve original sound unless the user enables live strumming.
      // Acoustic tones alternate genuine light and firm takes. Electric
      // tones retain their samples and soften the transient instead.
      let light=false,curve=1,weight=1;
      if(project.liveFeel&&strummed&&action!=='x'){
        const signature=c.root+':'+c.kind,delta=lastLiveStroke?t-lastLiveStroke.t:Infinity;
        const repeated=lastLiveStroke?.signature===signature&&delta>0&&delta<=Math.max(.17,60/project.bpm*.28);
        const index=repeated?lastLiveStroke.index+1:0;
        if(repeated&&(action==='D'||action==='U')){
          light=action==='U'||index%2===1;
          // Subtle change of speed *within* the stroke, never the beat itself.
          curve=index%2===1?1.07:.93;
          weight=light?.95:1.02;
        }
        lastLiveStroke={t,signature,index};
      }else if(action!=='-')lastLiveStroke=null;
      notes.forEach(({s,m,art},i)=>{
        const span=(notes.length-1)*gap;
        const offset=strummed&&notes.length>1?(curve===1?i*gap:span*Math.pow(i/(notes.length-1),curve)):0;
        note(s,m,t+offset,vol*(strummed?1-i*.045:1)*weight,action==='x',art,light?'soft-strum':art);
      });
    }
    let noise=null;function drum(k,t,velocity){
      const v=velocity===2?1:.65;
      const osc=(type,f1,f2,vol,dur)=>{const s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f1,t);s.frequency.exponentialRampToValueAtTime(f2,t+Math.min(.12,dur*.65));g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(g);g.connect(buses.drums);track(s,t,t+dur+.01);};
      const hiss=(type,hz,vol,dur)=>{if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const x=noise.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;}
        const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type=type;f.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(buses.drums);track(s,t,t+dur+.01);};
      if(k==='k'){osc('sine',145,47,.85,.3);hiss('bandpass',2600,.16,.025);}
      else if(k==='s'){osc('triangle',190,110,.22,.10);hiss('highpass',1400,.50,.19);}
      else if(k==='t'||k==='T'){osc('sine',k==='t'?200:105,k==='t'?120:65,.65,.34);hiss('lowpass',2100,.12,.07);}
      else hiss('highpass',k==='c'?4600:7200,k==='c'?.38:.25,k==='c'?1.15:k==='o'?.34:.065);
    }
    function bass(c,t){if(!c)return;const m=36+c.root,src=ac.createOscillator(),g=ac.createGain();src.type='triangle';src.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.28,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+Math.min(.65,60/project.bpm*.92));src.connect(g);g.connect(buses.bass);track(src,t,t+.68);}
    let lastChord;
    function tick(i,t){const len=project.beats*8,b=project.bars[Math.floor(i/len)],j=i%len,c=atChord(b,j);
      const sig=c?c.root+':'+c.kind:'rest';
      if(lastChord!==sig){for(let s=0;s<voice.length;s++){const old=voice[s];if(old){old.g.gain.cancelScheduledValues(t);old.g.gain.setTargetAtTime(0,t,.015);voice[s]=null;}}lastChord=sig;}
      if(project.enabled.guitar)guitar(c,b.guitar[j],t);if(project.enabled.drums)for(const [k] of DRUMS)if(b.drums[k][j])drum(k,t,b.drums[k][j]);if(project.enabled.bass&&j%8===0)bass(c,t);}
    function stopEngine(){const now=ac.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.009);for(const s of sources){try{s.stop(now+.04)}catch{}}setTimeout(()=>{master.disconnect();compressor.disconnect();},90);}
    return {tick,guitar,drum,stop:stopEngine};
  }
  let audio=null,previewEngine=null,previewTimer=0,previewToken=0,playToken=0;
  const transport={running:false,loading:false,cursor:0,next:0,start:0,startTick:0,timer:0,raf:0,engine:null};
  const durationTick=()=>60/current.bpm/8;
  function audioContext(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Этот браузер не поддерживает Web Audio.');if(!audio)audio=new C();if(audio.state==='suspended')audio.resume();return audio;}
  function stopPreview(){previewToken++;clearTimeout(previewTimer);if(previewEngine){previewEngine.stop();previewEngine=null;}}
  async function preview(c){if(transport.running||transport.loading||!c)return;let token;
    try{stopPreview();token=previewToken;const ac=audioContext(),p=copy(current);p.enabled.guitar=true;p.vol.guitar=Math.max(55,p.vol.guitar);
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
    if(seconds>180){toast('Экспорт WAV ограничен 3 минутами. JSON сохраняется без этого ограничения.');return;}
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){toast('Экспорт WAV не поддерживается браузером');return;}
    exporting=true;stop(false);toast('Подготавливаем WAV…');
    try{const sr=44100,ac=new Offline(1,Math.ceil((seconds+4)*sr),sr),recordings=await prepareGuitar(ac,p),e=engine(ac,p,ac.destination,recordings),unit=60/p.bpm/8;
      for(let i=0;i<p.bars.length*p.beats*8;i++)e.tick(i,i*unit);
      const b=await ac.startRendering(),samples=b.getChannelData(0),data=new ArrayBuffer(44+samples.length*2),v=new DataView(data);
      const str=(off,s)=>[...s].forEach((x,i)=>v.setUint8(off+i,x.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,data.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples.length*2,true);
      for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,bound(samples[i],-1,1)*32767,true);
      download(data,p.title.replace(/[<>:"/\\|?*]/g,'_')+'.wav','audio/wav');toast('WAV готов');
    }catch(e){toast('Не удалось экспортировать WAV: '+e.message);}finally{exporting=false;}
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.bar!==undefined){chooseBar(+b.dataset.bar);return;}
    if(b.dataset.palette){palette=b.dataset.palette;chromatic=current.key;render();return;}
    if(b.dataset.tool){tool=b.dataset.tool;all('[data-tool]').forEach(x=>{x.classList.toggle('selected',x.dataset.tool===tool);x.setAttribute('aria-pressed',x.dataset.tool===tool);});return;}
    if(b.dataset.chord){const [r,k]=b.dataset.chord.split(':');setChord({root:+r,kind:k,name:b.dataset.name});return;}
    if(b.dataset.cell){const t=+b.dataset.tick;if(b.dataset.cell==='chord'){picked=t;render();return;}
      if(b.dataset.cell==='guitar'){mutate(()=>bar().guitar[t]=bar().guitar[t]===tool?'-':tool);}
      else{mutate(()=>bar().drums[b.dataset.drum][t]=(bar().drums[b.dataset.drum][t]+1)%3);}return;}
    const a=b.dataset.act;
    if(a==='course'){history.replaceState({v:'course'},'');show('course');}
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
    else if(a==='applyrhythm')mutate(()=>{const src=copy(bar());for(const b of current.bars){b.guitar=copy(src.guitar);b.drums=copy(src.drums);}});
    else if(a==='clear')mutate(()=>{bar().guitar.fill('-');for(const [k] of DRUMS)bar().drums[k].fill(0);});
  });
  root.addEventListener('change',async e=>{
    const el=e.target,v=el.value;
    if(el.id==='st-title'){const title=v.trim().slice(0,100)||'Без названия';if(title!==current.title){undo.push(copy(current));if(undo.length>40)undo.shift();redo=[];current.title=title;$s('#st-project').selectedOptions[0].textContent=title;$s('[data-act=undo]').disabled=false;$s('[data-act=redo]').disabled=true;}el.value=title;persist();}
    else if(el.id==='st-project'){const p=projects.find(p=>p.id===v);if(p)switchProject(p);}
    else if(el.id==='st-bpm')mutate(()=>current.bpm=bound(Math.round(+v||100),30,250));
    else if(el.id==='st-meter')changeMeter(+v);
    else if(el.id==='st-key')mutate(()=>{current.key=+v;chromatic=+v;});
    else if(el.id==='st-mode')mutate(()=>current.mode=v);
    else if(el.id==='st-tone'){mutate(()=>current.tone=v);preview(atChord(bar(),picked));}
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
  window.GuitarStudio={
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

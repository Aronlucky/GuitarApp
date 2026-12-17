// Melody sketchpad. Degrees, rather than absolute pitches, survive transposition.
(()=>{
  const root=document.getElementById('view-melody'),api=GuitarStudio.course;
  const key='ga.melody.v1',copy=x=>JSON.parse(JSON.stringify(x));
  const presets=[
    ['Ночная прогулка',9,'minor',[0,5,2,6],'hall',112],
    ['Солнечное утро',0,'major',[0,4,5,3],'acoustic',96],
    ['После дождя',2,'minor',[0,3,6,0],'nylon',82]
  ];
  const tips=[
    'Начните с двух-трёх соседних нот. На первую долю попробуйте ноту аккорда — она отмечена точкой.',
    'Ответьте на первую фразу. Повторите её ритм, но поднимите или опустите последнюю ноту.',
    'Верните знакомый мотив. Оставьте несколько пустых клеток, чтобы дать ему прозвучать.',
    'Для завершения попробуйте основную ноту гаммы. Для перехода к началу оставьте мелодию на соседней ноте.'
  ];
  const blank=()=>Array(8).fill(-1);
  const lengths=Array.from({length:16},(_,i)=>(i+1)*4);
  function resize(p,n){
    const len=p.rows.length;
    while(p.rows.length<n){
      const i=p.rows.length%len;
      p.rows.push(p.rows[i].slice());p.chords.push(p.chords[i]);
    }
    p.rows.length=p.chords.length=n;
    return p;
  }
  function seed(i,n=8){
    const [,tonic,mode,chords,tone,bpm]=presets[i];
    const rows=[
      [[0,-1,2,3,4,-1,2,-1],[0,-1,2,3,5,-1,4,-1],[2,-1,3,4,6,-1,4,-1],[4,-1,3,2,1,-1,0,-1]],
      [[2,3,4,-1,7,-1,4,-1],[1,2,3,-1,6,-1,4,-1],[2,3,4,-1,5,4,2,-1],[3,-1,2,1,0,-1,-1,-1]],
      [[4,-1,-1,3,2,-1,0,-1],[5,-1,-1,4,3,-1,2,-1],[4,-1,3,-1,1,-1,-1,2],[2,-1,1,-1,0,-1,-1,-1]]
    ];
    return resize({tonic,mode,chords:chords.slice(),tone,bpm,back:true,drums:false,
      rows:rows[i]},n);
  }
  const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
  function restore(){
    try{
      const p=JSON.parse(localStorage.getItem(key));
      if(int(p.tonic,12)&&['major','minor'].includes(p.mode)&&Object.hasOwn(api.tones,p.tone)&&
        int(p.bpm,181)&&p.bpm>=50&&Array.isArray(p.chords)&&lengths.includes(p.chords.length)&&p.chords.every(v=>int(v,7))&&
        Array.isArray(p.rows)&&p.rows.length===p.chords.length&&p.rows.every(r=>Array.isArray(r)&&r.length===8&&r.every(v=>int(v+1,9))))return p;
    }catch{}
    return seed(0);
  }
  let one=false,settings=window.innerWidth>760;
  let state=restore(),bar=0,undo=[],redo=[],session=null,saved=true;
  const scale=()=>api.scale(state.tonic,state.mode);
  const names=()=>{const ns=scale().map(x=>x.c.name.replace(/(dim|m)$/,''));return [...ns,ns[0]+' ↑'];};
  const fits=(n,b)=>[0,2,4].includes((n-state.chords[b]+7)%7);
  function position(n,sc){
    const base=55+(state.tonic-7+12)%12;
    const midi=base+(n===7?12:(sc[n].c.root-state.tonic+12)%12);
    const string=api.tuning.findLastIndex(open=>open<=midi);
    return (6-string)+':'+(midi-api.tuning[string]);
  }
  function project(){
    const sc=scale(),p=api.newProject('Мелодия · '+state.chords.map(i=>sc[i].c.name).join(' – '));
    p.bpm=state.bpm;p.key=state.tonic;p.mode=state.mode;p.tone=state.tone;
    p.tracks=[{tone:p.tone,level:95,pan:0,on:true},{tone:'acoustic',level:48,pan:-18,on:state.back}];
    p.enabled.drums=state.drums;p.vol.drums=30;
    p.bars=state.rows.map((row,i)=>{
      const b=api.defaultBar(4,sc[state.chords[i]].c);
      if(i%8===0)b.section='Мелодия · '+(1+i/8);
      const rhythm=Array(32).fill('-');rhythm[0]='D';rhythm[16]='D';rhythm[28]='U';
      b.parts=[{chords:copy(b.chords),guitar:rhythm}];
      b.guitar.fill('-');
      row.forEach((v,j)=>{if(v>=0)b.guitar[4*j]=position(v,sc);});
      return b;
    });
    return p;
  }
  function variant(b,model){
    const row=blank(),pick=a=>a[Math.floor(Math.random()*a.length)];
    let last=pick([1,2,3,4]);
    const pattern=model?model.flatMap((v,i)=>v<0?[]:[i]):pick([[0,2,3,4,6],[0,1,2,4,7],[0,3,4,5,6],[0,2,4,6]]);
    for(const i of pattern){
      const target=model?model[i]:last+pick([-1,1,1,-1,0]);
      const allowed=Array.from({length:8},(_,n)=>n).filter(n=>i%4||fits(n,b));
      const distance=n=>Math.abs(n-target)+(i?Math.abs(n-last)*.4:0);
      row[i]=last=allowed.sort((a,b)=>distance(a)-distance(b))[0];
    }
    if(b%4===3){row[6]=last>4?7:0;row[7]=-1;}
    return row;
  }
  let audition=null;
  function endAudition(){
    audition?.engine?.stop();audition=null;
  }
  async function hear(n){
    endAudition();
    const token=audition={};
    try{
      const ac=ctx(),p=project(),code=position(n,scale());
      p.bars=p.bars.slice(0,1);p.tracks.length=1;
      p.bars[0].guitar.fill('-');p.bars[0].guitar[0]=code;
      const samples=await GuitarStudio.prepareGuitar(ac,p);
      if(audition!==token)return;
      token.engine=GuitarStudio.engine(ac,p,ac.destination,samples);
      token.engine.guitar(null,code,ac.currentTime+.008,0,p.tone);
      setTimeout(()=>{if(audition===token)endAudition();},1300);
    }catch{if(audition===token)toast('Не удалось проиграть ноту');}
  }
  root.addEventListener('contextmenu',e=>{
    const cell=e.target.closest('[data-note]');
    if(!cell)return;
    e.preventDefault();hear(+cell.dataset.note);
  });
  function stop(){
    endAudition();
    if(session){clearInterval(session.timer);cancelAnimationFrame(session.frame);session.engine?.stop();session=null;}
    root.querySelectorAll('.ml-now').forEach(el=>el.classList.remove('ml-now'));
    const live=root.querySelector('#ml-live');if(live)live.textContent='';
    const btn=root.querySelector('[data-do=play]');if(btn)btn.textContent='▶ Слушать по кругу';
  }
  async function play(){
    stop();
    const ac=ctx(),p=project(),s=session={p,loop:true};

    try{
      root.querySelector('[data-do=play]').textContent='■ Стоп';
      const warm=copy(p),sc=scale();
      warm.bars[0].guitar=Array.from({length:8},(_,n)=>position(n,sc));
      const samples=await GuitarStudio.prepareGuitar(ac,warm);
      if(session!==s)return;
      const engine=s.engine=GuitarStudio.engine(ac,p,ac.destination,samples);
      const start=ac.currentTime+.06,unit=60/p.bpm/8;
      let next=0,last=-1;
      function schedule(){
        next=Math.max(next,Math.floor((ac.currentTime-start)/unit));
        while(start+next*unit<ac.currentTime+.1){
          engine.tick(one?bar*32+next%32:next%(32*p.bars.length),Math.max(ac.currentTime,start+next*unit));next++;
        }
      }
      function paint(){
        const elapsed=Math.floor(Math.max(0,ac.currentTime-start)/unit/4);
        const step=one?bar*8+elapsed%8:elapsed%(8*p.bars.length);
        if(last!==step||!root.querySelector('.ml-now')){
          const live=root.querySelector('#ml-live');
          if(live)live.textContent='▶ Такт '+(1+Math.floor(step/8));
          root.querySelectorAll('.ml-now').forEach(el=>el.classList.remove('ml-now'));
          root.querySelectorAll('[data-time="'+step+'"]').forEach(el=>el.classList.add('ml-now'));
          last=step;
        }
        s.frame=requestAnimationFrame(paint);
      }
      schedule();s.timer=setInterval(schedule,25);paint();
    }catch(err){if(session===s){stop();toast('Не удалось воспроизвести мелодию');}}
  }
  const loopSettings=()=>[state.bpm,state.tone,state.tonic,state.mode,state.back,state.drums,...state.chords].join('|');
  function commit(fn,history=true){
    if(history){undo.push(copy(state));if(undo.length>60)undo.shift();redo=[];}
    const old=loopSettings();
    fn();bar=Math.min(bar,state.rows.length-1);
    try{localStorage.setItem(key,JSON.stringify(state));saved=true;}catch{saved=false;}
    const restart=session?.loop&&(!session.timer||old!==loopSettings());
    if(session?.timer&&!restart)Object.assign(session.p,project());
    else stop();
    render();
    if(restart)play();
  }
  const button=(act,text,cls='')=>`<button class="st-btn ${cls}" data-do="${act}">${text}</button>`;
  const select=(id,label,items,val)=>`<label class="st-field">${label}<select data-field="${id}">${items.map(([v,name])=>`<option value="${v}" ${v===val?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
  function render(){
    const sc=scale(),ns=names(),row=state.rows[bar],ch=state.chords[bar];
    const opts=sc.map(({c},i)=>[i,c.name]);
    const page=Math.floor(bar/8)*8;
    const steps=['1','и','2','и','3','и','4','и'];
    const degrees=ns.map((_,n)=>n).reverse();
    root.innerHTML=`
      <div class="st-hero"><div><div class="st-kicker">${state.rows.length} ${state.rows.length%10===4&&state.rows.length%100!==14?"такта":"тактов"} · 4/4</div><h2>Мастерская мелодий</h2>
      <div class="muted">Включите повтор и нажимайте клетки. Правая кнопка мыши — послушать ноту без изменения мелодии.</div></div>
      ${button('send','Открыть в студии →')}</div>
      <div class="st-panel">
        <details class="ml-settings" ${settings?'open':''}><summary>${esc(api.notes[state.tonic])} ${state.mode==='minor'?'минор':'мажор'} · ${state.bpm} BPM · Настройки и примеры</summary>
        <div class="st-fields">
          ${select('seed','Начать с примера',[[-1,'Выбрать пример'],...presets.map(([n],i)=>[i,n])],-1)}
          ${select('tonic','Тоника',api.notes.map((n,i)=>[i,n]),state.tonic)}
          ${select('mode','Лад',[['major','Мажор'],['minor','Минор']],state.mode)}
          ${select('tone','Гитара',Object.entries(api.tones),state.tone)}
          <label class="st-field">Темп<input type="number" min="50" max="180" data-field="bpm" value="${state.bpm}"></label>
        </div></details>
        <div class="st-transport ml-transport">
          ${button('play',session?.timer?'■ Стоп':'▶ Слушать по кругу','primary')}
          <label><input type="checkbox" data-field="one" ${one?'checked':''}> Один такт</label>
          ${['back','drums'].map((k,i)=>`<label><input type="checkbox" data-field="${k}" ${state[k]?'checked':''}> ${i?'Барабаны':'Аккорды'}</label>`).join('')}
          ${button('generate','✦ Новая мелодия')}${button('undo','↶ Отменить')}${button('redo','↷ Вернуть')}
        </div>
        <div class="ml-pages">
          <label>Тактов <select data-field="length">${lengths.map(n=>`<option ${n===state.rows.length?'selected':''}>${n}</option>`).join('')}</select></label>
          ${state.rows.length>8?`<label>Показать <select data-field="page">${state.rows.map((_,i)=>i%8?'':`<option value="${i}" ${i===page?'selected':''}>${i+1}–${Math.min(i+8,state.rows.length)}</option>`).join('')}</select></label>`:''}
          <output id="ml-live"></output>
        </div>
        <div class="ml-bars">${state.rows.map((r,i)=>i<page||i>=page+8?'':`<button data-phrase="${i}" aria-pressed="${bar===i}"><strong>${i+1} · ${esc(opts[state.chords[i]][1])}</strong>
          <span>${r.map((v,j)=>`<i data-time="${i*8+j}">${v>=0?`<b style="bottom:${v*12}%"></b>`:''}</i>`).join('')}</span></button>`).join('')}</div>
        <div class="st-transport">${select('chord','Аккорд такта '+(bar+1),opts,ch)}
          ${button('variation','Другой мотив')}${button('repeat','Повторить предыдущий')}${button('clear','Очистить такт')}</div>
        <div class="ml-work">
          <div class="ml-grid"><span></span>${steps.map((x,j)=>`<b data-time="${8*bar+j}">${x}</b>`).join('')}
          ${degrees.map(n=>`<button class="ml-name" data-sound="${n}" title="Послушать">${esc(ns[n])}</button>`+
          row.map((v,j)=>`<button data-note="${n}" data-col="${j}" data-time="${8*bar+j}" class="${j%2?'':'strong'}" aria-pressed="${v===n}" aria-label="${ns[n]}, шаг ${j+1}">${v===n?esc(ns[n].replace(' ↑','')):fits(n,bar)?'•':''}</button>`).join('')).join('')}</div>
          <div class="ml-tip"><div class="st-kicker">Подсказка · такт ${bar+1}</div><h3>${esc(opts[ch][1])} · ${[0,2,4].map(d=>ns[(ch+d)%7]).join('  ')}</h3>
          <p>${tips[bar%4]}</p>
          <div class="st-small">Все строки входят в гамму. Точки — ноты текущего аккорда. Нажмите название слева, чтобы услышать ноту. Повторное нажатие клетки убирает её. Пустая клетка пропускает удар.</div></div>
        </div>
        <div class="st-head"><h3>Как сыграть · такт ${bar+1}</h3><span class="st-small">${saved?'Черновик на устройстве':'Нет места для сохранения'}</span></div>
        ${GuitarStudio.tabHTML(project(),bar,0)}
        <p class="st-help">Верхняя линия — тонкая струна. Цифра обозначает лад, 0 — открытую струну. В студии мелодия станет первой гитарой, аккорды — второй.</p>
      </div>`;
    const details=root.querySelector('.ml-settings');
    details.ontoggle=()=>{if(details.isConnected)settings=details.open;};
    for(const [k,disabled] of [['undo',!undo.length],['redo',!redo.length],['repeat',!bar]])root.querySelector('[data-do='+k+']').disabled=disabled;
  }
  root.addEventListener('change',e=>{
    const field=e.target.dataset.field,v=e.target.value;
    if(!field)return;
    if(field==='page'){bar=+v;render();return;}
    if(field==='length'&&+v<state.rows.length&&!confirm('Убрать такты после '+v+'? Их можно вернуть кнопкой «Отменить».')){
      e.target.value=state.rows.length;return;
    }
    if(field==='one'){one=e.target.checked;return;}
    commit(()=>{
      if(field==='seed'){if(+v>=0){state=seed(+v,state.rows.length);bar=0;}}
      else if(field==='length')resize(state,+v);
      else if(field==='chord')state.chords[bar]=+v;
      else if(field==='bpm')state.bpm=Math.max(50,Math.min(180,Math.round(+v||100)));
      else state[field]=e.target.type==='checkbox'?e.target.checked:field==='tonic'?+v:v;
    });
  });
  root.addEventListener('click',e=>{
    const el=e.target.closest('button');if(!el)return;
    const {phrase,note,col,sound,do:action}=el.dataset;
    if(phrase!==undefined){bar=+phrase;render();return;}
    if(sound!==undefined){hear(+sound);return;}
    if(note!==undefined){
      const value=state.rows[bar][+col]===+note?-1:+note;
      commit(()=>state.rows[bar][+col]=value);
      if(!session&&value>=0)hear(value);
      return;
    }
    if(action==='play'){
      if(session?.loop){stop();render();}else play();
    }else if(action==='send'){
      stop();
      const ok=api.addProject(project());
      history.replaceState({v:'studio'},'');show('studio');
      toast(ok?'Мелодия добавлена в новый проект':'Проект открыт, сохраните его через экспорт JSON');
    }else if(action==='undo'||action==='redo'){
      const [from,to]=action==='undo'?[undo,redo]:[redo,undo];
      if(from.length)commit(()=>{to.push(state);state=from.pop();},false);
    }else commit(()=>{
      if(action==='clear')state.rows[bar]=blank();
      if(action==='repeat'&&bar)state.rows[bar]=state.rows[bar-1].slice();
      if(action==='variation')state.rows[bar]=variant(bar);
      if(action==='generate'){
        const first=variant(0);
        let motif=first;
        state.rows=state.rows.map((_,i)=>{
          if(i%4===0)motif=i===0?first:variant(i,i%8?null:first);
          return i%4===0?motif:variant(i,i%4===3?null:motif);
        });
      }
    });
  });
  window.GuitarMelody={open:render,leave:stop};
  window.addEventListener('pagehide',stop);
})();

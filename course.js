/* Beginner composition workshop. Drafts are independent of studio projects. */
(() => {
  'use strict';
  const root=document.getElementById('view-course'), studio=window.GuitarStudio?.course;
  if(!root||!studio)return;
  const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
  const STORE='ga.course.v1', copy=x=>JSON.parse(JSON.stringify(x)), limit=(x,a,b)=>Math.min(b,Math.max(a,x));
  const LESSONS=[
    {title:'Тональность и настроение',tag:'Гармония',time:'4 мин',goal:'Выбрать музыкальный центр своей песни.',
      theory:'Тональность — это система нот и аккордов вокруг главной ноты, тоники. В до мажоре используются C, D, E, F, G, A, B. До минор отличается пониженной III, VI и VII ступенями. Мажор и минор часто воспринимаются по-разному, но настроение зависит также от темпа, ритма и исполнения.',
      tip:'Сначала выбери до мажор, соль мажор или ля минор: многие аккорды этих тональностей удобно сыграть на гитаре. Послушай мажор и минор на одной тонике — так проще услышать разницу.',
      question:'Что в первую очередь определяет тонику?',answers:['Самая громкая нота','Главная нота, к которой тяготеет гармония','Самая высокая нота'],correct:1,why:'Тоника — устойчивый центр тональности; она не обязана быть самой громкой или высокой.'},
    {title:'Четыре аккорда',tag:'Гармония',time:'7 мин',goal:'Собрать гармоническую последовательность из четырёх тактов.',
      theory:'Трезвучия строятся на ступенях гаммы. I (i в миноре) — тоническая опора. IV и ii часто подготавливают движение; V в мажоре и гармоническом миноре создаёт тяготение к тонике. В натуральном миноре v обычно минорная, поэтому её тяготение слабее. Это распространённые приёмы, а не обязательные правила.',
      tip:'Начни с тоники, попробуй создать движение к V, а затем вернуться к I. После этого попробуй цикл, который заканчивается не на I: при повторении он может звучать естественно.',
      question:'Почему V → I часто звучит как завершение в мажоре?',answers:['V может создавать напряжение, которое разрешается в тонику','У этих аккордов всегда одинаковые ноты','Любая песня обязана закончиться на V'],correct:0,why:'В доминанте есть вводный тон, обычно тяготеющий на полутон к тонике. Это один из способов создать ощущение разрешения.'},
    {title:'Пульс, темп и бой',tag:'Ритм',time:'6 мин',goal:'Превратить аккорды в ритмическую гитарную партию.',
      theory:'BPM показывает число четвертных долей в минуту в нашем размере 4/4. В такте четыре доли. Каждую можно поделить на две восьмые: 1-и, 2-и, 3-и, 4-и. Бой — последовательность ударов вниз, вверх и пауз; акцент выделяет нужную долю.',
      tip:'Сравни одинаковые аккорды четвертями и восьмыми. Затем убери один или два удара и оставь паузу: ритм не обязан заполнять все клетки.',
      question:'Сколько восьмых помещается в одном такте 4/4?',answers:['4','6','8'],correct:2,why:'Четыре четверти × две восьмые = восемь восьмых.'},
    {title:'Перебор и мотив',tag:'Гитара',time:'6 мин',goal:'Создать более спокойную партию на той же гармонии.',
      theory:'При переборе струны звучат по очереди, поэтому один аккорд превращается в последовательность нот. Повторяющийся ритмический или мелодический рисунок может стать мотивом. Если сохранять форму мотива при смене аккорда, появляется связность; изменяя отдельные ноты или паузы, можно добавить развитие.',
      tip:'Начни с низкой звучащей струны (Б), затем попробуй струны 3–2–1. Нумерация идёт от тонкой струны (1) к толстой (6). Если выбранная струна заглушена аппликатурой, она не прозвучит.',
      question:'Что происходит при переборе?',answers:['Все аккорды автоматически становятся минорными','Струны аккорда извлекаются последовательно','Темп автоматически удваивается'],correct:1,why:'Перебор меняет способ извлечения звуков аккорда, не обязательно меняя саму гармонию или темп.'},
    {title:'Ритм-секция',tag:'Аранжировка',time:'6 мин',goal:'Добавить ударные и по желанию бас.',
      theory:'Бочка даёт низкий удар, малый барабан подчёркивает ритм, хай-хэт делит пульс. В распространённом рок-бите малый звучит на второй и четвёртой долях. Бас часто связывает гармонию и ритм, но может играть и самостоятельную мелодию.',
      tip:'Сначала послушай ударные отдельно. Поставь бочку на 1 и 3, малый на 2 и 4, хэт на восьмые. Попробуй убрать удар или добавить бочку между долями.',
      question:'На каких долях обычно стоит малый в простом рок-бите 4/4?',answers:['2 и 4','1 и 3','Только на 1'],correct:0,why:'Малый на 2 и 4 создаёт backbeat — распространённую основу рок- и поп-ритма.'},
    {title:'Форма песни',tag:'Аранжировка',time:'5 мин',goal:'Превратить один цикл в куплет и припев.',
      theory:'Форма — порядок разделов. Буква A может обозначать куплет, B — припев. Даже одна гармоническая последовательность способна звучать по-разному: тихий перебор и редкие ударные в A, более плотный бой и полный бит в B. Для отдельного припева можно выбрать и другую гармонию.',
      tip:'Послушай переход A → B. Повторение помогает запомнить идею, контраст — заметить новый раздел. Не обязательно менять все музыкальные элементы одновременно.',
      question:'Как можно сделать припев контрастным, не меняя тональность?',answers:['Только повышением громкости до максимума','Никак: обязательно нужна новая тональность','Изменить бой, плотность ударных и последовательность аккордов'],correct:2,why:'Контраст может возникать из гармонии, динамики, ритма, тембра, регистра или их сочетания.'},
    {title:'Первый готовый трек',tag:'Финал',time:'5 мин',goal:'Подобрать звук, послушать песню целиком и перенести её в Студию.',
      theory:'Завершающий этап — проверить, что части сочетаются, инструменты слышны и ничего не мешает главной идее. Тембр определяет характер звука, а баланс громкости — соотношение партий. Прослушивание целиком помогает заметить слишком однообразные участки или резкие переходы.',
      tip:'Сначала оставь умеренные уровни громкости. Сравни акустику и чистую электрогитару, попробуй немного изменить темп. Затем перенеси черновик в полноценный редактор, где уже можно исправить отдельные такты.',
      question:'Что стоит сделать перед тем, как считать черновик законченным?',answers:['Прослушать целиком, проверить баланс и переходы','Всегда добавить максимум ударных','Обязательно ускорить до 200 BPM'],correct:0,why:'Целостное прослушивание позволяет оценить композицию, а выбор темпа и количества инструментов зависит от идеи.'}
  ];
  const DEFAULT={lesson:0,completed:[],answers:{},key:0,mode:'major',degrees:[0,4,5,3],chorus:[3,0,4,5],separate:false,
    bpm:100,strum:['D','-','D','U','-','U','D','U'],arp:['B','3','2','1','B','3','2','1'],
    drum:{k:[1,0,0,0,1,0,0,0],s:[0,0,1,0,0,0,1,0],h:[1,1,1,1,1,1,1,1]},
    bass:true,form:'AB',versePicking:true,verseLight:true,tone:'clean',guitarVol:75,drumVol:50,bassVol:45,title:'Моя первая песня'};
  function sanitizeDraft(raw){
    const d=copy(DEFAULT),r=raw&&typeof raw==='object'?raw:{};
    d.lesson=Number.isInteger(r.lesson)?limit(r.lesson,0,LESSONS.length-1):0;
    d.answers={};d.completed=[];
    for(let i=0;i<LESSONS.length;i++){
      if(Number.isInteger(r.answers?.[i])&&r.answers[i]>=0&&r.answers[i]<LESSONS[i].answers.length)d.answers[i]=r.answers[i];
      if(d.answers[i]===LESSONS[i].correct)d.completed.push(i);
    }
    d.key=Number.isInteger(r.key)?limit(r.key,0,11):0;d.mode=['major','minor','harmonic'].includes(r.mode)?r.mode:'major';
    for(const k of ['degrees','chorus'])if(Array.isArray(r[k])&&r[k].length===4)d[k]=r[k].map((n,i)=>Number.isInteger(n)&&n>=0&&n<7?n:d[k][i]);
    d.bpm=Number.isFinite(r.bpm)?limit(Math.round(r.bpm),60,160):d.bpm;
    for(const [k,allowed] of [['strum',['D','U','d','u','x','-']],['arp',['B','1','2','3','4','5','6','-']]])
      if(Array.isArray(r[k])&&r[k].length===8)d[k]=r[k].map(v=>allowed.includes(v)?v:'-');
    for(const k of ['k','s','h'])if(Array.isArray(r.drum?.[k])&&r.drum[k].length===8)d.drum[k]=r.drum[k].map(v=>v===2?2:v===1?1:0);
    for(const k of ['bass','separate','versePicking','verseLight'])if(typeof r[k]==='boolean')d[k]=r[k];
    d.form=['AB','AABB','ABAB'].includes(r.form)?r.form:'AB';
    if(Object.hasOwn(studio.tones,r.tone))d.tone=r.tone;
    for(const k of ['guitarVol','drumVol','bassVol'])if(Number.isFinite(r[k]))d[k]=limit(r[k],0,100);
    if(typeof r.title==='string')d.title=r.title.slice(0,100);
    return d;
  }
  let draft;
  try{draft=sanitizeDraft(JSON.parse(localStorage.getItem(STORE)||'null'));}catch{draft=sanitizeDraft(null);}
  let position=0,tool='D',arpTool='B',playing=false,playName='',saved=true,playToken=0,playOffset=0;
  const strumPresets={
    'Четверти':['D','-','D','-','D','-','D','-'],
    'Восьмые':['D','U','D','U','D','U','D','U'],
    'Бой с паузами':['D','-','D','U','-','U','D','U'],
    'Акценты':['D','U','d','U','D','U','d','U']
  };
  const arpPresets={'Восходящий':['B','3','2','1','B','3','2','1'],'Вверх-вниз':['B','3','2','1','2','3','2','1'],'С паузой':['B','-','3','2','B','-','2','1']};
  const drumPresets={
    'Рок':copy(DEFAULT.drum),
    'Редкий':{k:[1,0,0,0,1,0,0,0],s:[0,0,1,0,0,0,1,0],h:[1,0,1,0,1,0,1,0]},
    'Драйв':{k:[1,0,1,0,1,0,1,0],s:[0,0,2,0,0,0,2,0],h:[2,1,1,1,2,1,1,1]}
  };
  const symbols={D:'↓',U:'↑',d:'⇣',u:'⇡',x:'×',B:'Б','-':'·'};
  const count=['1','и','2','и','3','и','4','и'];
  const scale=(mode=draft.mode)=>studio.scale(draft.key,mode);
  const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(draft));saved=true;}catch{saved=false;}const e=q('#gc-save');if(e)e.textContent=saved?'● Черновик и прогресс сохранены':'Не удалось сохранить черновик';};
  const go=v=>{history.replaceState({v},'');show(v);};
  const htmlBtn=(label,action,cls='',attrs='')=>`<button type="button" class="st-btn ${cls}" data-gc="${action}" ${attrs}>${label}</button>`;
  const choice=(label,action,active,attrs='')=>htmlBtn(label,action,active?'selected':'',`aria-pressed="${active}" ${attrs}`);
  const opt=(value,label,selection)=>`<option value="${esc(value)}" ${String(selection)===String(value)?'selected':''}>${esc(label)}</option>`;
  const audioBtn=(label,kind)=>htmlBtn('▶ '+label,'listen','primary',`data-example="${kind}"`);
  // Standard studio projects are built from the draft, so transfer is lossless.
  function makeSong(d,kind='full'){
    const p=studio.newProject(d.title.trim()||'Моя первая песня');p.key=d.key;p.mode=d.mode;p.bpm=d.bpm;p.tracks[0].tone=p.tone=d.tone;
    p.vol={guitar:d.guitarVol,drums:d.drumVol,bass:d.bassVol};
    p.enabled={guitar:kind!=='drumsOnly',drums:['full','verse','band','drumsOnly'].includes(kind),bass:d.bass&&['full','verse','band'].includes(kind)};
    const mapped=studio.scale(d.key,d.mode);
    let parts=kind==='full'?[...d.form]:['B'];
    if(kind==='verse')parts=['A'];
    const pattern=kind==='quarter'?strumPresets['Четверти']:kind==='eighth'?strumPresets['Восьмые']:d.strum;
    let sectionBars=parts.flatMap(part=>{
      const degrees=kind==='full'&&part==='B'&&d.separate?d.chorus:d.degrees;
      return degrees.map(degree=>{
        const b=studio.defaultBar(4,mapped[degree].c);b.guitar.fill('-');Object.values(b.drums).forEach(a=>a.fill(0));
        const notes=kind==='harmony'?strumPresets['Четверти']:(kind==='arp'||(part==='A'&&d.versePicking))?d.arp:pattern;
        notes.forEach((v,i)=>b.guitar[i*4]=v);
        if(p.enabled.drums)for(const k of ['k','s','h'])d.drum[k].forEach((v,i)=>{
          if((kind==='full'||kind==='verse')&&part==='A'&&d.verseLight){b.drums[k][i*4]=k==='s'?0:k==='h'&&i%2!==0?0:v?1:0;}
          else b.drums[k][i*4]=v;
        });
        return b;
      });
    });
    p.bars=kind==='drumsOnly'?sectionBars.slice(0,2):sectionBars;
    return p;
  }
  function singleChord(key,mode,index=0){
    const p=studio.newProject('Пример'),c=studio.scale(key,mode)[index].c;
    p.key=key;p.mode=mode;p.bpm=100;p.tracks[0].tone=p.tone=draft.tone;p.enabled.drums=false;p.enabled.bass=false;
    p.bars=[studio.defaultBar(4,c)];p.bars[0].guitar.fill('-');p.bars[0].guitar[0]='D';return p;
  }
  function stopListening(){playToken++;studio.stop();playing=false;playName='';playOffset=0;audioUI(0,-1);}
  function audioUI(progress=0,tick=-1){
    q('#gc-progress')?.style.setProperty('width',(progress*100)+'%');
    const status=q('#gc-audio-status');if(status)status.textContent=playing?'Воспроизводится: '+playName:'Готово к прослушиванию';
    const stop=q('#gc-stop');if(stop)stop.disabled=!playing;
    const bar=Math.floor(tick/32)+playOffset,step=Math.floor((tick%32)/4);
    qa('[data-audio-bar]').forEach(el=>el.classList.toggle('sounding',tick>=0&&+el.dataset.audioBar===bar));
    qa('[data-audio-step]').forEach(el=>el.classList.toggle('sounding',tick>=0&&+el.dataset.audioStep===step));
  }
  function listen(project,name,offset=0){
    stopListening();const token=++playToken;playing=true;playName=name;playOffset=offset;audioUI();
    studio.play(project,(p,t)=>{if(token===playToken)audioUI(p,t);},()=>{if(token===playToken){playing=false;audioUI(1,-1);}},err=>{
      if(token===playToken){playing=false;audioUI();toast('Не удалось воспроизвести: '+err.message);}
    });
  }
  function mutate(fn){stopListening();fn();save();render();}
  function setLesson(i){stopListening();draft.lesson=limit(i,0,LESSONS.length-1);position=0;save();render();window.scrollTo(0,0);}
  const currentDegrees=()=>draft.degrees;
  function harmonyHint(){
    const d=draft.degrees,s=scale(),last=d[3],dominant=draft.mode!=='minor';
    if(d.every(v=>v===d[0]))return 'Сейчас все такты используют один аккорд. Это может стать остинато; для эксперимента попробуй заменить второй такт на IV, а третий на V.';
    if(d[2]===4&&last===0&&dominant)return `Ты создал переход ${s[4].c.name} → ${s[0].c.name}: доминанта разрешается в тонику. Послушай ощущение завершения.`;
    if(d[0]===0&&last===4&&dominant)return 'Последний аккорд — доминанта, а первый — тоника. При повторении цикла напряжение разрешается на его начале.';
    if(last===0)return 'Последний аккорд — тоника. Сравни звучание с вариантом, где последний такт заменён на другую ступень.';
    if(d[0]!==0)return 'Ты начинаешь не с тоники — это тоже допустимо. Попробуй сравнить с вариантом, начинающимся с I/i, чтобы услышать разницу.';
    return 'Гармония начинается с тоники, но завершается на другой ступени. Это может создавать ощущение продолжения — прислушайся к переходу обратно к первому такту.';
  }
  function rhythmHint(which){
    const a=draft[which],hits=a.filter(v=>v!=='-').length;
    if(!hits)return 'Сейчас в такте только паузы. Добавь хотя бы одну клетку, чтобы услышать партию.';
    if(which==='arp')return a[0]==='B'?'Низкая струна в начале помогает обозначить аккорд. Попробуй повторить мотив во второй половине такта или изменить его окончание.':'Попробуй начать с Б и сравнить: басовая нота может подчеркнуть смену аккорда.';
    const off=a.some((v,i)=>i%2===1&&v!=='-');
    return off?`В рисунке ${hits} из 8 возможных ударов; есть удары между основными долями. Сравни звучание с четвертями.`:'Удары стоят на основных долях. Для разнообразия попробуй добавить удар на одну из клеток «и».';
  }
  function drumHint(){
    const d=draft.drum;
    if(!Object.values(d).some(row=>row.some(Boolean)))return 'Все ударные выключены. Добавь бочку и послушай, как она обозначает пульс.';
    if(d.s[2]&&d.s[6])return 'Малый на 2 и 4 образует узнаваемый backbeat. Попробуй переставить один удар бочки, не меняя малый.';
    return 'У тебя собственный рисунок. Для сравнения попробуй малый на второй и четвёртой долях — это не правило, а полезная отправная точка.';
  }
  function progressionHTML(degrees=draft.degrees,interactive=false,offset=0){
    return `<div class="gc-progression">${degrees.map((idx,i)=>{
      const {degree,c}=scale()[idx];
      return `<${interactive?'button type="button"':'div'} class="gc-chord-tile ${interactive&&position===i?'picked':''}" data-audio-bar="${i+offset}" ${interactive?'data-gc="position" data-value="'+i+'" aria-pressed="'+(position===i)+'"':''}><small>${interactive?'Такт '+(i+1):degree}</small><strong>${esc(c.name)}</strong><span>${interactive?degree:''}</span></${interactive?'button':'div'}>`;
    }).join('')}</div>`;
  }
  function toolsHTML(names,selected,action){return `<div class="gc-tools">${names.map(([v,n])=>choice(n,action,selected===v,`data-value="${v}"`)).join('')}</div>`;}
  function rhythmHTML(which){
    const vals=draft[which],selected=which==='strum'?tool:arpTool;
    return `<div class="gc-rhythm"><div class="gc-count">${count.map((v,i)=>`<span class="${i%2===0?'beat':''}">${v}</span>`).join('')}</div><div class="gc-beats">${vals.map((v,i)=>`<button type="button" class="gc-beat ${v!=='-'?'hit':''} ${i%2===0?'beat':''}" data-gc="${which}-cell" data-value="${i}" data-audio-step="${i}" aria-label="${i+1} восьмая: ${esc(symbols[v]||v)}">${symbols[v]||v}</button>`).join('')}</div><small class="muted">Выбранный инструмент: ${symbols[selected]||selected}. Нажми клетку, чтобы вставить или убрать его.</small></div>`;
  }
  function practice(i){
    const s=scale();
    if(i===0)return `<h3>Выбери тональность</h3><p>Сначала послушай два варианта с одинаковой тоникой, затем выбери тот, который подходит твоей идее.</p>
      <div class="gc-fields"><label class="st-field">Тоника<select id="gc-key">${studio.notes.map((n,i)=>opt(i,n,draft.key)).join('')}</select></label></div>
      <div class="gc-compare">${[['major','Мажор','Большая терция','Часто светлее'],['minor','Минор','Малая терция','Часто мягче или напряжённее']].map(([v,n,t,desc])=>`<div class="gc-option ${draft.mode===v?'picked':''}"><div class="gc-row"><strong>${n}</strong><span class="gc-tag">${t}</span></div><div class="gc-chord-preview">${studio.diagram(scale(v)[0].c)}<div><b>${esc(scale(v)[0].c.name)}</b><div class="st-small">${desc}</div></div></div><div class="gc-row">${htmlBtn('▶ Слушать','listen','',`data-example="${v}"`)}${choice(draft.mode===v?'✓ Выбрано':'Выбрать','mode',draft.mode===v,`data-value="${v}"`)}</div></div>`).join('')}</div>
      <details class="gc-details"><summary>А что такое гармонический минор?</summary><p>В нём VII ступень повышена на полутон относительно натурального минора. Поэтому доминанта V становится мажорной и сильнее тяготеет к i.</p><div class="gc-row">${htmlBtn('▶ Слушать V → i','listen','', 'data-example="harmonic"')}${choice('Выбрать гармонический минор','mode',draft.mode==='harmonic','data-value="harmonic"')}</div></details>
      <p class="gc-note">Твоя тональность: <b>${esc(studio.notes[draft.key])} · ${draft.mode==='major'?'мажор':draft.mode==='minor'?'натуральный минор':'гармонический минор'}</b>. Аккорды следующих уроков будут построены именно в ней.</p>`;
    if(i===1)return `<h3>Собери последовательность</h3><p>Выбери такт, затем нажми на нужный аккорд. Чтобы не начинать с нуля, можешь использовать одну из подсказок.</p>
      ${progressionHTML(currentDegrees(),true)}
      <div class="gc-chord-list">${s.map(({degree,c},j)=>`<button class="gc-palette ${currentDegrees()[position]===j?'picked':''}" data-gc="chord" data-value="${j}" aria-label="${esc(degree+' '+c.name)}"><small>${degree}</small><b>${esc(c.name)}</b>${studio.diagram(c)}<span>${j===0?'Тоника':j===4?'Доминантовая ступень':j===3?'Субдоминанта':''}</span></button>`).join('')}</div>
      <div class="gc-label">Попробуй готовые идеи</div><div class="gc-tools">${(draft.mode==='major'?[['I–IV–V–I',[0,3,4,0]],['I–V–vi–IV',[0,4,5,3]],['I–vi–IV–V',[0,5,3,4]]]:[['i–iv–v/V–i',[0,3,4,0]],['i–VI–III–VII',[0,5,2,6]],['i–VII–VI–v/V',[0,6,5,4]]]).map(([name,arr])=>htmlBtn(name,'progression','',`data-value="${arr.join(',')}"`)).join('')}</div>
      <div class="gc-row">${audioBtn('Послушать гармонию','harmony')}${htmlBtn('▶ Только выбранный аккорд','listen','','data-example="selected"')}</div><p class="gc-note"><b>Подсказка по твоей гармонии:</b> ${harmonyHint()}</p>`;
    if(i===2)return `<h3>Нарисуй свой бой</h3><label class="gc-range"><span>Темп <b id="gc-bpm-value">${draft.bpm} BPM</b></span><input id="gc-bpm" type="range" min="60" max="160" value="${draft.bpm}"></label>
      <div class="gc-tools">${Object.keys(strumPresets).map(v=>htmlBtn(v,'strum-preset','',`data-value="${v}"`)).join('')}</div>
      ${toolsHTML([['D','↓ Вниз'],['U','↑ Вверх'],['d','⇣ Акцент'],['u','⇡ Акцент вверх'],['x','× Глушение'],['-','· Пауза']],tool,'strum-tool')}
      ${rhythmHTML('strum')}<p class="gc-note"><b>По твоему рисунку:</b> ${rhythmHint('strum')}</p><div class="gc-row gc-listen-row">${audioBtn('Мой бой','strum')}${htmlBtn('▶ Сравнить четверти','listen','','data-example="quarter"')}${htmlBtn('▶ Сравнить восьмые','listen','','data-example="eighth"')}</div>`;
    if(i===3)return `<h3>Придумай перебор</h3><p>Восьмые те же, но вместо стрелок используются номера струн.</p><div class="gc-tools">${Object.keys(arpPresets).map(v=>htmlBtn(v,'arp-preset','',`data-value="${v}"`)).join('')}</div>
      ${toolsHTML([['B','Б · Бас'],['6','6'],['5','5'],['4','4'],['3','3'],['2','2'],['1','1'],['-','· Пауза']],arpTool,'arp-tool')}
      ${rhythmHTML('arp')}<p class="gc-note"><b>По твоему рисунку:</b> ${rhythmHint('arp')}</p><div class="gc-row gc-listen-row">${audioBtn('Мой перебор','arp')}${htmlBtn('▶ Сравнить с боем','listen','','data-example="strum"')}</div>
      <label class="gc-check"><input type="checkbox" id="gc-versePicking" ${draft.versePicking?'checked':''}> Использовать перебор в куплете</label>`;
    if(i===4)return `<h3>Собери бит</h3><p>Нажми клетку: <b>·</b> — пауза, <b>●</b> — удар, <b>◆</b> — акцент.</p><div class="gc-tools">${Object.keys(drumPresets).map(v=>htmlBtn(v,'drum-preset','',`data-value="${v}"`)).join('')}</div>
      <div class="gc-drum-grid"><span></span>${count.map((v,i)=>`<span class="gc-count-cell ${i%2===0?'beat':''}">${v}</span>`).join('')}${[['k','Бочка'],['s','Малый'],['h','Хэт']].map(([k,n])=>`<b class="gc-drum-label">${n}</b>${draft.drum[k].map((v,i)=>`<button class="gc-beat gc-drum ${v?'hit':''} ${i%2===0?'beat':''}" data-gc="drum-cell" data-kind="${k}" data-value="${i}" data-audio-step="${i}" aria-label="${n}, восьмая ${i+1}: ${v===2?'акцент':v?'удар':'пауза'}">${v===2?'◆':v?'●':'·'}</button>`).join('')}`).join('')}</div>
      <p class="gc-note"><b>По твоему биту:</b> ${drumHint()}</p><label class="gc-check"><input type="checkbox" id="gc-bass" ${draft.bass?'checked':''}> Добавить автоматический бас (основные тоны аккордов)</label>
      <div class="gc-row gc-listen-row">${audioBtn('Ударные отдельно','drumsOnly')}${htmlBtn('▶ Вместе с гитарой','listen','primary','data-example="band"')}</div>`;
    if(i===5)return `<h3>Выбери форму</h3><div class="gc-form-options">${[['AB','A → B','8 тактов'],['AABB','A → A → B → B','16 тактов'],['ABAB','A → B → A → B','16 тактов']].map(([v,n,t])=>`<button class="gc-form-option ${draft.form===v?'picked':''}" data-gc="form" data-value="${v}" aria-pressed="${draft.form===v}"><strong>${n}</strong><small>${t}</small></button>`).join('')}</div>
      <div class="gc-arrangement">${[...draft.form].map((part,j)=>`<div class="gc-section ${part==='A'?'verse':'chorus'}"><small>${j*4+1}–${j*4+4} такты</small><strong>${part} · ${part==='A'?'Куплет':'Припев'}</strong><span>${part==='A'&&draft.versePicking?'Перебор':'Бой'} · ${part==='A'&&draft.verseLight?'лёгкий бит':'полный бит'}</span></div>`).join('')}</div>
      <label class="gc-check"><input type="checkbox" id="gc-verseLight" ${draft.verseLight?'checked':''}> Облегчить ударные в куплете</label>
      <label class="gc-check"><input type="checkbox" id="gc-separate" ${draft.separate?'checked':''}> Использовать отдельную гармонию в припеве</label>
      ${draft.separate?`<div class="gc-label">Аккорды припева</div><div class="gc-progression">${draft.chorus.map((n,i)=>`<label class="st-field">Такт ${i+1}<select data-chorus-index="${i}">${s.map(({degree,c},j)=>opt(j,degree+' · '+c.name,n)).join('')}</select></label>`).join('')}</div>`:''}
      <div class="gc-row gc-listen-row">${audioBtn('Всю форму','full')}${htmlBtn('▶ Только куплет','listen','','data-example="verse"')}</div>`;
    const song=makeSong(draft);
    return `<h3>Твой первый трек</h3><label class="st-field">Название<input id="gc-title" type="text" maxlength="100" value="${esc(draft.title)}"></label><div class="gc-final-summary"><div><small>Тональность</small><strong>${esc(studio.notes[draft.key])} · ${draft.mode==='major'?'мажор':draft.mode==='minor'?'минор':'гарм. минор'}</strong></div><div><small>Темп</small><strong>${draft.bpm} BPM</strong></div><div><small>Длительность</small><strong>${Math.round(song.bars.length*240/draft.bpm)} сек.</strong></div><div><small>Форма</small><strong>${draft.form.split('').join('–')}</strong></div></div>
      <div class="gc-label">Гитарный звук</div><label class="st-field"><select id="gc-tone" aria-label="Гитарный звук">${Object.entries(studio.tones).map(([v,n])=>opt(v,n,draft.tone)).join('')}</select></label>
      <div class="gc-mix">${[['guitarVol','Гитара'],['drumVol','Барабаны'],['bassVol','Бас']].map(([k,n])=>`<label class="gc-range"><span>${n}<b id="gc-${k}-value">${draft[k]}%</b></span><input type="range" min="0" max="100" id="gc-${k}" value="${draft[k]}" ${k==='bassVol'&&!draft.bass?'disabled':''}></label>`).join('')}</div>
      <div class="gc-label">Прогрессия песни</div>${[...draft.form].map((part,j)=>`<div class="gc-final-part"><small>${part} · ${part==='A'?'Куплет':'Припев'}</small>${progressionHTML(part==='B'&&draft.separate?draft.chorus:draft.degrees,false,j*4)}</div>`).join('')}
      <div class="gc-row gc-listen-row">${audioBtn('Послушать песню','full')}${htmlBtn('Сохранить в Студию →','transfer','primary')}</div><p class="gc-note">Будет создан новый проект в полноценном редакторе. Твои другие песни не изменятся; учебный черновик тоже останется доступен.</p>`;
  }
  function quizHTML(i){
    const l=LESSONS[i],a=draft.answers[i],correct=a===l.correct;
    return `<div class="gc-card gc-quiz"><div class="gc-row"><div class="gc-kicker">Проверка понимания</div>${correct?'<span class="gc-tag good">✓ Пройдено</span>':''}</div><h3>${l.question}</h3><div class="gc-answers">${l.answers.map((answer,j)=>`<button class="gc-answer ${a===j?(correct?'correct':'wrong'):''}" aria-pressed="${a===j}" data-gc="answer" data-value="${j}"><span>${String.fromCharCode(65+j)}</span>${answer}</button>`).join('')}</div>${a===undefined?'':`<div class="gc-feedback ${correct?'good':'retry'}" role="status"><strong>${correct?'Верно!':'Не совсем — попробуй ещё раз.'}</strong><div>${correct?l.why:'Вернись к объяснению и послушай примеры, затем выбери другой вариант.'}</div></div>`}</div>`;
  }
  function render(){
    const i=draft.lesson,l=LESSONS[i],done=draft.completed.length,complete=done===LESSONS.length;
    root.innerHTML=`
      <div class="gc-top"><div><div class="gc-kicker">Guitar Studio · Учебный режим</div><h2>Научись сочинять музыку</h2><p>Одна песня, семь шагов. Теория, практика и звук — от первой гармонии до готовой аранжировки.</p></div>${htmlBtn('← Полноценная студия','studio')}</div>
      <div class="gc-overview"><div class="gc-row"><b>${complete?'✓ Курс пройден':'Твой прогресс'}</b><span>${done} из ${LESSONS.length} уроков</span></div><div class="gc-course-progress" role="progressbar" aria-label="Прогресс уроков" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${LESSONS.length}"><i style="width:${done/LESSONS.length*100}%"></i></div><small id="gc-save">${saved?'● Черновик и прогресс сохранены':'Не удалось сохранить черновик'}</small></div>
      <div class="gc-layout"><aside class="gc-sidebar"><div class="gc-kicker">План курса</div><div class="gc-lessons">${LESSONS.map((x,j)=>`<button class="gc-lesson ${i===j?'active':''}" data-gc="lesson" data-value="${j}" ${j===i?'aria-current="step"':''}><span class="gc-number ${draft.completed.includes(j)?'done':''}">${draft.completed.includes(j)?'✓':j+1}</span><span><b>${x.title}</b><small>${x.tag} · ${x.time}</small></span></button>`).join('')}</div></aside>
      <div class="gc-main"><div class="gc-lesson-header"><div class="gc-row"><span class="gc-tag">Урок ${i+1} / ${LESSONS.length}</span><span class="st-small">${l.time} · ${l.tag}</span></div><h2>${l.title}</h2><p>${l.goal}</p></div>
      <div class="gc-card gc-theory"><div class="gc-kicker">01 · Теория</div><p>${l.theory}</p><div class="gc-tip"><b>💡 Подсказка</b><p>${l.tip}</p></div></div>
      <div class="gc-card gc-practice"><div class="gc-kicker">02 · Попробуй сам</div>${practice(i)}<div class="gc-transport"><div class="gc-row"><span class="st-small" id="gc-audio-status" role="status">Готово к прослушиванию</span><button type="button" class="st-btn" id="gc-stop" data-gc="stop" disabled>■ Стоп</button></div><div class="gc-audio-progress"><i id="gc-progress"></i></div></div></div>
      ${quizHTML(i)}
      <div class="gc-next"><button class="st-btn" data-gc="prev" ${i===0?'disabled':''}>← Назад</button><span class="st-small">${draft.completed.includes(i)?'Урок пройден':'Ответь на вопрос, чтобы отметить урок пройденным'}</span>${i<LESSONS.length-1?htmlBtn('Следующий урок →','next','primary'):htmlBtn('В Студию →','studio','primary')}</div>
      </div></div>`;
    audioUI();
    const lessons=q('.gc-lessons'),active=q('.gc-lesson.active');
    if(lessons&&active&&lessons.scrollWidth>lessons.clientWidth)lessons.scrollLeft=Math.max(0,active.offsetLeft-lessons.offsetLeft-8);
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-gc]');if(!el)return;const a=el.dataset.gc,v=el.dataset.value;
    if(a==='studio'){go('studio');return;}
    if(a==='lesson'){setLesson(+v);return;}
    if(a==='prev'||a==='next'){setLesson(draft.lesson+(a==='prev'?-1:1));return;}
    if(a==='stop'){stopListening();return;}
    if(a==='mode'){mutate(()=>draft.mode=v);return;}
    if(a==='position'){stopListening();position=+v;render();return;}
    if(a==='chord'){
      mutate(()=>{currentDegrees()[position]=+v;});
      listen(singleChord(draft.key,draft.mode,+v),'аккорд '+scale()[+v].c.name,position);return;
    }
    if(a==='progression'){mutate(()=>{draft.degrees=v.split(',').map(Number);});return;}
    if(a==='strum-tool'||a==='arp-tool'){
      if(a==='strum-tool')tool=v;else arpTool=v;
      stopListening();render();return;
    }
    if(a==='strum-cell'||a==='arp-cell'){
      const k=a==='strum-cell'?'strum':'arp',value=k==='strum'?tool:arpTool;
      mutate(()=>draft[k][+v]=draft[k][+v]===value?'-':value);return;
    }
    if(a==='strum-preset'){mutate(()=>draft.strum=copy(strumPresets[v]));return;}
    if(a==='arp-preset'){mutate(()=>draft.arp=copy(arpPresets[v]));return;}
    if(a==='drum-preset'){mutate(()=>draft.drum=copy(drumPresets[v]));return;}
    if(a==='drum-cell'){mutate(()=>{const row=draft.drum[el.dataset.kind];row[+v]=(row[+v]+1)%3;});return;}
    if(a==='form'){mutate(()=>draft.form=v);return;}
    if(a==='answer'){
      const i=draft.lesson;draft.answers[i]=+v;
      draft.completed=draft.completed.filter(j=>j!==i);
      if(+v===LESSONS[i].correct)draft.completed.push(i);
      stopListening();save();render();return;
    }
    if(a==='listen'){
      const k=el.dataset.example;
      if(k==='major'||k==='minor'){listen(singleChord(draft.key,k),k==='major'?'мажор':'минор');return;}
      if(k==='harmonic'){
        const p=singleChord(draft.key,'harmonic',4),last=singleChord(draft.key,'harmonic',0);p.bars.push(last.bars[0]);listen(p,'V → i');return;
      }
      if(k==='selected'){listen(singleChord(draft.key,draft.mode,currentDegrees()[position]),'выбранный аккорд',position);return;}
      const names={harmony:'гармония',strum:'бой',quarter:'четверти',eighth:'восьмые',arp:'перебор',drumsOnly:'ударные',band:'ритм-секция',full:'песня целиком',verse:'куплет'};
      listen(makeSong(draft,k),names[k]||'пример');return;
    }
    if(a==='transfer'){
      stopListening();const input=q('#gc-title');if(input)draft.title=input.value.slice(0,100);save();
      try{const ok=studio.addProject(makeSong(draft));go('studio');toast(ok?'Учебная песня сохранена как новый проект':'Проект открыт. Сохранение не удалось — экспортируйте JSON.');}
      catch(err){toast('Не удалось открыть проект: '+err.message);}return;
    }
  });
  root.addEventListener('change',e=>{
    const el=e.target,v=el.value,k=el.id.replace('gc-','');
    if(k==='title'){draft.title=v.slice(0,100);save();return;}
    if(k==='key'){mutate(()=>draft.key=+v);return;}
    if(k==='tone'){mutate(()=>draft.tone=v);return;}
    if(['bass','versePicking','verseLight','separate'].includes(k)){mutate(()=>draft[k]=el.checked);return;}
    if(el.dataset.chorusIndex!==undefined){mutate(()=>draft.chorus[+el.dataset.chorusIndex]=+v);return;}
  });
  root.addEventListener('input',e=>{
    const k=e.target.id.replace('gc-','');
    if(k==='title'){draft.title=e.target.value.slice(0,100);save();}
    if(['bpm','guitarVol','drumVol','bassVol'].includes(k)){
      stopListening();draft[k]=+e.target.value;const display=q('#gc-'+k+'-value');
      if(display)display.textContent=draft[k]+(k==='bpm'?' BPM':'%');save();
    }
  });
  window.addEventListener('pagehide',()=>{save();stopListening();});
  window.GuitarCourse={open(){save();render();},leave(){save();stopListening();}};
})();

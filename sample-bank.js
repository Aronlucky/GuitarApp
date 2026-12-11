/* Local CC0 guitar recordings. Decode on demand, never fetch third-party URLs. */
(() => {
  'use strict';
  const entries=window.GuitarSampleManifest||{};
  const cache=new Map(),pending=new Map(),MAX_CACHE=84;
  const family=tone=>tone==='nylon'?'nylon':tone==='acoustic'?'steel':'electric';
  function pick(tone,string,midi,art='normal',variant=0){
    const key=family(tone),bank=entries[key]||[];
    const layer=key==='electric'?0:art==='accent'||(key==='nylon'&&art==='strum')?1:0;
    let best=null,distance=Infinity;
    for(const x of bank){
      if(x.l!==layer||(key!=='electric'&&x.s!==string))continue;
      const d=Math.abs(x.m-midi)+(key==='electric'&&x.s!==string?.08:0);
      if(d<distance){best=x;distance=d;}
    }
    if(!variant||!best)return best;
    // Alternate genuine takes for repeated strokes. Never change the played
    // pitch: the sampler transposes the chosen recording back to MIDI.
    if(key!=='electric'&&art==='strum'){
      const alternate=bank.find(x=>x.s===string&&x.m===best.m&&x.l!==best.l);
      if(alternate)return alternate;
    }
    if(key==='electric'){
      let alternate=null,dist=Infinity;
      for(const x of bank){
        if(x===best||x.l!==layer||Math.abs(x.m-midi)>2)continue;
        const d=Math.abs(x.m-midi)+(x.s!==string?.08:0);
        if(d<dist){alternate=x;dist=d;}
      }
      if(alternate)return alternate;
    }
    return best;
  }
  function normalize(ac,decoded){
    // Keep the real attack and decay, compensate for quiet recording levels.
    const chans=decoded.numberOfChannels,rate=decoded.sampleRate,limit=Math.min(decoded.length,Math.ceil(rate*4));
    let peak=0;
    for(let c=0;c<chans;c++){const x=decoded.getChannelData(c);for(let i=0;i<Math.min(limit,rate*.7);i++)peak=Math.max(peak,Math.abs(x[i]));}
    if(peak<1e-5)throw Error('Empty guitar sample');
    // Remove varying dead air before the pick hits the string; keep a small
    // pre-roll so the recorded transient is not cut off.
    let onset=limit;const threshold=Math.max(1e-5,peak*.02);
    for(let c=0;c<chans;c++){const x=decoded.getChannelData(c);
      for(let i=0;i<Math.min(limit,rate*.2);i++)if(Math.abs(x[i])>=threshold){onset=Math.min(onset,i);break;}
    }
    const offset=onset===limit?0:Math.max(0,onset-Math.ceil(rate*.0015));
    const size=limit-offset,gain=Math.min(18,.75/peak),b=ac.createBuffer(chans,size,rate);
    for(let c=0;c<chans;c++){const x=decoded.getChannelData(c),y=b.getChannelData(c);for(let i=0;i<size;i++){
      const fade=Math.min(1,i/(rate*.001),(size-i)/(rate*.075));y[i]=Math.max(-1,Math.min(1,x[i+offset]*gain*fade));
    }}
    return b;
  }
  function remember(path,buffer){
    cache.delete(path);cache.set(path,buffer);
    while(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);
    return buffer;
  }
  function cachedFile(path){const value=cache.get(path);if(value){cache.delete(path);cache.set(path,value);}return value;}
  async function load(ac,entry){
    if(!entry)return null;
    const path=entry.p,ready=cachedFile(path);if(ready)return ready;
    if(pending.has(path))return pending.get(path);
    const promise=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
      try{
        const res=await fetch('samples/'+path,{signal:controller.signal});if(!res.ok)throw Error('Sample not available');
        const bytes=await res.arrayBuffer(),decoded=await ac.decodeAudioData(bytes);
        return remember(path,normalize(ac,decoded));
      }catch{return null;}finally{clearTimeout(timer);pending.delete(path);}
    })();
    pending.set(path,promise);return promise;
  }
  // Limit simultaneous decodes and keep the song's own map alive while playing.
  async function prepare(ac,requests){
    const unique=new Map(),result=new Map();for(const r of requests){const e=pick(r.tone,r.s,r.m,r.art);if(e)unique.set(e.p,e);
      if(r.variants){const alt=pick(r.tone,r.s,r.m,r.art,1);if(alt)unique.set(alt.p,alt);}
    }
    const queue=[...unique.values()];let at=0,expired=false,timer;
    async function worker(){while(!expired&&at<queue.length){const x=queue[at++],buffer=await load(ac,x);if(buffer)result.set(x.p,buffer);}}
    await Promise.race([
      Promise.all(Array.from({length:Math.min(6,queue.length)},worker)),
      new Promise(resolve=>{timer=setTimeout(()=>{expired=true;resolve();},9000);})
    ]);
    clearTimeout(timer);
    // The returned snapshot stays fixed for this playback, even if a late download finishes.
    const snapshot=new Map(result);snapshot.requested=queue.length;return snapshot;
  }
  function sample(tone,s,m,art,map,variant=0){
    const primary=pick(tone,s,m,art),alt=variant?pick(tone,s,m,art,variant):primary;
    for(const entry of [alt,primary]){
      if(!entry)continue;
      const buffer=map?map.get(entry.p):cachedFile(entry.p);
      if(buffer)return {buffer,rate:2**((m-entry.m)/12),root:entry.m};
    }
    return null;
  }
  window.GuitarSamples={pick,prepare,sample,family};
})();

/* Local CC0 guitar recordings. Decode on demand, never fetch third-party URLs. */
(() => {
  'use strict';
  const entries=window.GuitarSampleManifest||{};
  const cache=new Map(),pending=new Map(),MAX_CACHE=84;
  const family=tone=>tone==='nylon'?'nylon':tone==='acoustic'?'steel':'electric';
  function pick(tone,string,midi,art='normal'){
    const key=family(tone),bank=entries[key]||[];
    const layer=key==='electric'?0:art==='soft-strum'?2:art==='accent'||(key==='nylon'&&art==='strum')?1:0;
    let best=null,distance=Infinity;
    for(const x of bank){
      if(x.l!==layer||(key!=='electric'&&x.s!==string))continue;
      const d=Math.abs(x.m-midi)+(key==='electric'&&x.s!==string?.08:0);
      if(d<distance){best=x;distance=d;}
    }
    if(art==='alternate'&&key==='electric'&&best){
      // A neighbouring recording gives a real second attack. Transposition
      // is limited to a major third and playback still targets the same MIDI.
      let other=null;
      for(const x of bank){
        const d=Math.abs(x.m-midi);
        if(x.m!==best.m&&d<=4&&(!other||d<Math.abs(other.m-midi)))other=x;
      }
      return other||best;
    }
    return best;
  }
  function normalize(ac,decoded){
    // Keep the real attack and decay, compensate for quiet recording levels.
    const chans=decoded.numberOfChannels,rate=decoded.sampleRate,limit=Math.min(decoded.length,Math.ceil(rate*4));
    let peak=0;
    for(let c=0;c<chans;c++){const x=decoded.getChannelData(c);for(let i=0;i<Math.min(limit,rate*.7);i++)peak=Math.max(peak,Math.abs(x[i]));}
    if(peak<1e-5)throw Error('Empty guitar sample');
    // Retain the pick transient, but align quiet lead-ins before scheduling a stroke.
    let start=Math.floor(rate*.065);
    for(let c=0;c<chans;c++){
      const data=decoded.getChannelData(c);
      for(let j=0;j<start;j++)if(Math.abs(data[j])>peak*.042){start=j;break;}
    }
    start=Math.max(0,Math.min(limit-1,start-Math.ceil(rate*.002)));
    const gain=Math.min(18,.75/peak),b=ac.createBuffer(chans,limit-start,rate);
    for(let c=0;c<chans;c++){const x=decoded.getChannelData(c),y=b.getChannelData(c);for(let i=0;i<b.length;i++){
      const fade=Math.min(1,i/(rate*.0015),(b.length-i)/(rate*.075));y[i]=Math.max(-1,Math.min(1,x[i+start]*gain*fade));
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
    const unique=new Map(),result=new Map();for(const r of requests){const e=pick(r.tone,r.s,r.m,r.art);if(e)unique.set(e.p,e);}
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
  function sample(tone,s,m,art,map){
    const entry=pick(tone,s,m,art);
    const candidates=art==='alternate'?[entry,pick(tone,s,m,'normal')]:art==='soft-strum'?[entry,pick(tone,s,m,'strum')]:[entry];
    for(const x of candidates){if(!x)continue;
      const buffer=map?map.get(x.p):cachedFile(x.p);
      if(buffer)return {buffer,rate:2**((m-x.m)/12),root:x.m};
    }
    return null;
  }
  window.GuitarSamples={pick,prepare,sample,family};
})();

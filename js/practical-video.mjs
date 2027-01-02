// Only an approved and submitted question may expose a playback button.
// The media service rechecks the authenticated portal session on every request.
import {markMediaSession} from './private-video-logout.mjs?v=20270102-private-video-pilot';
const ID=/^IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/;
const ORIGIN='https://video.k-bigdata.kr';
const node=(doc,tag,props={},text='')=>{const e=doc.createElement(tag);for(const [k,v] of Object.entries(props))e.setAttribute(k,String(v));if(text)e.textContent=text;return e;};
export function createPracticeVideo({root,rpc,getToken,fetcher=fetch,https=location.protocol==='https:'}){
 const doc=root.ownerDocument;const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('portal-practice-video'):null;let generation=0,playing=null,sessionOpen=false,pendingEnd=Promise.resolve(),pendingOpen=Promise.resolve();
 function stopPlayer(){
  if(playing){playing.video.pause();playing.video.removeAttribute('src');for(const t of playing.video.querySelectorAll('track'))t.remove();playing.video.load();playing.panel.remove();if(playing.button.isConnected)playing.button.hidden=false;playing=null;}
 }
 function close(){
  generation++;stopPlayer();
  if(sessionOpen){sessionOpen=false;pendingEnd=pendingEnd.catch(()=>{}).then(()=>fetcher(ORIGIN+'/session/end',{method:'POST',credentials:'include',cache:'no-store',keepalive:true}).catch(()=>{}));}
 }
 async function mount(enabled){
  if(!enabled||!https)return;
  const epoch=generation,slots=[...root.querySelectorAll('[data-private-video-id]')].filter(el=>ID.test(el.dataset.privateVideoId)&&!el.querySelector('button'));
  const ids=[...new Set(slots.map(el=>el.dataset.privateVideoId))];if(!ids.length)return;
  let available;try{available=await rpc('portal_practice_video_available',{p_ids:ids});}catch{return;}
  if(epoch!==generation||!Array.isArray(available))return;
  const set=new Set(available.filter(x=>typeof x==='string'&&ID.test(x)));
  for(const slot of slots){
   if(!slot.isConnected||!set.has(slot.dataset.privateVideoId)||slot.querySelector('button'))continue;
   const button=node(doc,'button',{type:'button',class:'button button-primary','data-private-video':'open'},'풀이영상 보기');
   const status=node(doc,'p',{class:'round-status',role:'status','aria-live':'polite'});
   slot.append(button,status);
  }
 }
 const safePath=(p,id,type,version)=>typeof p==='string'&&p===('/'+type+'/'+id+'/v'+version);
 function open(slot,button){
  const id=slot.dataset.privateVideoId;if(!https||!ID.test(id)||button.disabled)return;
  close();const epoch=generation;
  const status=slot.querySelector('[role=status]');button.disabled=true;status.textContent='재생 권한을 확인하고 있습니다.';
  pendingOpen=pendingOpen.catch(()=>{}).then(async()=>{
  try{
   await pendingEnd;if(epoch!==generation||!slot.isConnected)return;const jwt=await getToken();if(!jwt)throw Error('session');
   markMediaSession(localStorage);
   const r=await fetcher(ORIGIN+'/session',{method:'POST',headers:{Authorization:'Bearer '+jwt,'Content-Type':'application/json'},credentials:'include',cache:'no-store',body:JSON.stringify({id})});
   if(!r.ok)throw Error('unavailable');
   const data=await r.json();sessionOpen=true;
   if(epoch!==generation||!slot.isConnected){sessionOpen=false;await fetcher(ORIGIN+'/session/end',{method:'POST',credentials:'include',cache:'no-store'}).catch(()=>{});return;}
   const ver=/\/v([1-9][0-9]{0,4})$/.exec(data.video||'')?.[1];
   if(!ver||!safePath(data.video,id,'video',ver)||(data.captions&&!safePath(data.captions,id,'captions',ver)))throw Error('invalid');
   const panel=node(doc,'section',{class:'practice-video-player','aria-label':'풀이영상 재생'});
   const video=node(doc,'video',{controls:'',playsinline:'',preload:'metadata',crossorigin:'use-credentials','aria-label':'문제 풀이영상'});
   if(data.captions)video.append(node(doc,'track',{kind:'captions',srclang:'ko',label:'한국어',src:ORIGIN+data.captions,default:''}));
   const toolbar=node(doc,'div',{class:'practice-video-tools'});
   const label=node(doc,'label',{},'재생 속도 ');
   const rate=node(doc,'select',{'aria-label':'재생 속도'});for(const value of [0.75,1,1.25,1.5,2]){const option=node(doc,'option',{value},value+'배');if(value===1)option.selected=true;rate.append(option);}
   rate.addEventListener('change',()=>{video.playbackRate=Number(rate.value);});
   label.append(rate);
   const closeButton=node(doc,'button',{type:'button',class:'button button-secondary'},'영상 닫기');closeButton.addEventListener('click',()=>{close();button.focus();});
   toolbar.append(label,closeButton);panel.append(video,toolbar);slot.append(panel);playing={video,panel,button};
   video.addEventListener('error',()=>{if(playing?.video!==video)return;close();status.textContent='영상을 재생하지 못했습니다. 다시 시도해 주세요.';});
   video.src=ORIGIN+data.video;button.hidden=true;status.textContent='';
  }catch{if(epoch===generation){close();status.textContent='영상을 재생할 수 없습니다. 잠시 후 다시 시도해 주세요.';}}
  finally{button.disabled=false;}
  });
 }
 root.addEventListener('click',e=>{const button=e.target.closest('[data-private-video=open]');if(button){e.preventDefault();const slot=button.closest('[data-private-video-id]');if(slot)void open(slot,button);}});
 root.addEventListener('toggle',e=>{if(playing&&e.target instanceof HTMLDetailsElement&&!e.target.open&&e.target.contains(playing.panel))close();},true);
 channel?.addEventListener('message',e=>{if(e.data==='mock-start'||e.data==='logout')close();});
 doc.addEventListener('portal-private-video-logout',close);
 return {mount,close,stopForMock(){close();channel?.postMessage('mock-start');}};
}

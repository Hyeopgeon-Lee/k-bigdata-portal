// Only an approved and submitted question may expose a playback button.
// The media service rechecks the authenticated portal session on every request.
const ID=/^IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/;
const EDGE='https://zjsindkakjfzmjgrkaou.supabase.co/functions/v1/practice-video-pilot';
const PUBLISHABLE='sb_publishable_g8oFA9J2ZFiBc-86wa2Pew_7DzoCZab';
const node=(doc,tag,props={},text='')=>{const e=doc.createElement(tag);for(const [k,v] of Object.entries(props))e.setAttribute(k,String(v));if(text)e.textContent=text;return e;};
export function createPracticeVideo({root,rpc,getToken,fetcher=fetch,https=location.protocol==='https:'}){
 const doc=root.ownerDocument;const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('portal-practice-video'):null;let generation=0,playing=null,controller=null,pendingOpen=Promise.resolve();
 function stopPlayer(){
  if(playing){playing.video.pause();playing.video.removeAttribute('src');for(const t of playing.video.querySelectorAll('track'))t.remove();playing.video.load();for(const url of playing.urls)URL.revokeObjectURL(url);playing.panel.remove();if(playing.button.isConnected)playing.button.hidden=false;playing=null;}
 }
 function close(){
  generation++;if(controller){controller.abort();controller=null;}stopPlayer();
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
 async function download(id,version,kind,jwt,size,signal){
  if(!Number.isSafeInteger(size)||size<1||size>(kind==='mp4'?26214400:1048576))throw Error('invalid');
  const response=await fetcher(EDGE,{method:'POST',headers:{Authorization:'Bearer '+jwt,apikey:PUBLISHABLE,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal,body:JSON.stringify({id,version,kind})});
  if(!response.ok||!response.headers.get('Content-Type')?.startsWith(kind==='mp4'?'video/mp4':'text/vtt'))throw Error('unavailable');
  if(Number(response.headers.get('Content-Length'))!==size)throw Error('invalid');
  const blob=await response.blob();if(blob.size!==size)throw Error('invalid');return blob;
 }
 function open(slot,button){
  const id=slot.dataset.privateVideoId;if(!https||!ID.test(id)||button.disabled)return;
  close();const epoch=generation;
  const status=slot.querySelector('[role=status]');button.disabled=true;status.textContent='재생 권한을 확인하고 있습니다.';
  pendingOpen=pendingOpen.catch(()=>{}).then(async()=>{
  let urls=[];
  try{
   if(epoch!==generation||!slot.isConnected)return;const jwt=await getToken();if(epoch!==generation||!slot.isConnected)return;if(!jwt)throw Error('session');
   const own=new AbortController();controller=own;
   const data=await rpc('portal_practice_video_access',{p_id:id});
   if(epoch!==generation||!slot.isConnected)return;
   if(!data||data.id!==id||!Number.isInteger(data.version)||data.version<1||data.version>99999)throw Error('invalid');
   const mp4=await download(id,data.version,'mp4',jwt,data.size_bytes,own.signal);
   const caption=data.caption_bytes?await download(id,data.version,'vtt',jwt,data.caption_bytes,own.signal):null;
   if(epoch!==generation||!slot.isConnected)return;
   urls=[URL.createObjectURL(mp4)];if(caption)urls.push(URL.createObjectURL(caption));
   const panel=node(doc,'section',{class:'practice-video-player','aria-label':'풀이영상 재생'});
   const video=node(doc,'video',{controls:'',playsinline:'',preload:'metadata','aria-label':'문제 풀이영상'});
   if(caption)video.append(node(doc,'track',{kind:'captions',srclang:'ko',label:'한국어',src:urls[1],default:''}));
   const toolbar=node(doc,'div',{class:'practice-video-tools'});
   const label=node(doc,'label',{},'재생 속도 ');
   const rate=node(doc,'select',{'aria-label':'재생 속도'});for(const value of [0.75,1,1.25,1.5,2]){const option=node(doc,'option',{value},value+'배');if(value===1)option.selected=true;rate.append(option);}
   rate.addEventListener('change',()=>{video.playbackRate=Number(rate.value);});
   label.append(rate);
   const closeButton=node(doc,'button',{type:'button',class:'button button-secondary'},'영상 닫기');closeButton.addEventListener('click',()=>{close();button.focus();});
   toolbar.append(label,closeButton);panel.append(video,toolbar);slot.append(panel);playing={video,panel,button,urls};
   video.addEventListener('error',()=>{if(playing?.video!==video)return;close();status.textContent='영상을 재생하지 못했습니다. 다시 시도해 주세요.';});
   video.src=urls[0];button.hidden=true;status.textContent='';
  }catch{if(!playing||playing.urls!==urls)for(const url of urls)URL.revokeObjectURL(url);if(epoch===generation){close();status.textContent='영상을 재생할 수 없습니다. 잠시 후 다시 시도해 주세요.';}}
  finally{if(epoch===generation)controller=null;button.disabled=false;}
  });
 }
 root.addEventListener('click',e=>{const button=e.target.closest('[data-private-video=open]');if(button){e.preventDefault();const slot=button.closest('[data-private-video-id]');if(slot)void open(slot,button);}});
 root.addEventListener('toggle',e=>{if(playing&&e.target instanceof HTMLDetailsElement&&!e.target.open&&e.target.contains(playing.panel))close();},true);
 channel?.addEventListener('message',e=>{if(e.data==='mock-start'||e.data==='logout')close();});
 doc.addEventListener('portal-private-video-logout',close);
 doc.defaultView?.addEventListener('pagehide',close);
 return {mount,close,stopForMock(){close();channel?.postMessage('mock-start');}};
}

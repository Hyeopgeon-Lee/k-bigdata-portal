import {qrService} from "./portal-qr.mjs?v=20261201-qr-1";

const service=qrService(location.href);
const notice=document.getElementById("learning-notice");
const fallback=document.getElementById("qr-fallback");
function showFallback(message){
  document.getElementById("learning-lock")?.remove();
  notice.hidden=true;
  document.getElementById("portal-auth-layer")?.remove();
  document.getElementById("qr-fallback-message").textContent=message;
  fallback.hidden=false;
}
if(!service){
  showFallback("QR코드 주소가 올바르지 않습니다. 이용할 서비스를 선택해 주세요.");
}else{
  // Email apps may reopen a matching URL in the same tab as a hash-only navigation.
  // Reload only for an actual Auth callback so the SDK initializes on the new tokens.
  window.addEventListener("hashchange",()=>{
    const callback=new URLSearchParams(location.hash.slice(1));
    if(callback.has("access_token")&&["recovery","signup","email"].includes(callback.get("type")))location.reload();
  });
  document.title=service.name+" | 빅데이터소프트웨어공학과 통합 포털";
  try{
    await import("./portal-auth.mjs?v=20270102-private-video-2");
  }catch{
    showFallback("로그인 서비스를 연결하지 못했습니다. 새로고침하거나 아래 서비스를 선택해 주세요.");
  }
}

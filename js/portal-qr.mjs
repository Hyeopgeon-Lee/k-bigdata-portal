// Permanent, same-origin QR destinations. Never accept a caller-supplied URL.
const services=Object.freeze({
  lunch:Object.freeze({id:"lunch",name:"학식 평가",lead:"오늘 학식에 대한 평가에 참여하려면 로그인해 주세요.",path:"/lunch.html"}),
  help:Object.freeze({id:"help",name:"학과 요청",lead:"학과에 요청이나 문의를 등록하려면 로그인해 주세요.",path:"/help.html"}),
  alumni:Object.freeze({id:"alumni",name:"졸업생 네트워크",lead:"졸업생 네트워크를 이용하려면 로그인해 주세요.",path:"/alumni/index.html"}),
  room:Object.freeze({id:"room",name:"프로젝트실 예약",lead:"8318호·8319호를 예약하려면 로그인해 주세요.",path:"/room.html"})
});
export function qrService(href){
  const url=new URL(href);
  if(url.pathname!=="/qr.html")return null;
  const values=url.searchParams.getAll("service");
  return values.length===1&&Object.hasOwn(services,values[0])?services[values[0]]:null;
}
export function qrEntryURL(origin,service){
  if(!Object.hasOwn(services,service))return null;
  return new URL("/qr.html?service="+service,origin).href;
}
export function qrAllowed(service,access,isAdmin){
  if(access?.read!==true)return false;
  if(service.id==="help"||service.id==="lunch")return access.write===true;
  if(service.id==="room")return access.write===true||isAdmin===true;
  return service.id==="alumni";
}

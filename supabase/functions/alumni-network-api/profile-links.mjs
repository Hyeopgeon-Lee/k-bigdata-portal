// Validate links without fetching third-party websites or exposing private URLs.
export const PROFILE_LINK_FIELDS = Object.freeze(["linkedin_url","github_url","tech_blog_url"]);
const labels={linkedin_url:"LinkedIn",github_url:"GitHub",tech_blog_url:"개인 기술 블로그"};
const reservedGithub=new Set(["about","apps","collections","contact","customer-stories","enterprise","events","explore","features","issues","join","login","marketplace","new","notifications","organizations","orgs","pricing","pulls","search","security","settings","site","sponsors","topics","trending","users"]);
export function normalizeProfileLink(field,value) {
 if(!PROFILE_LINK_FIELDS.includes(field))throw Error("알 수 없는 프로필 항목입니다.");
 if(value==null||value==="")return null;
 const fail=()=>{throw Error(labels[field]+" 주소가 올바르지 않습니다. HTTPS 프로필 주소를 입력해 주세요.");};
 if(typeof value!=="string")return fail();
 const raw=value.trim();
 if(!raw)return null;
 if(raw.length>500||!/^https:\/\//i.test(raw)||/[\x00-\x20\x7f\\]/.test(raw))return fail();
 let u;try{u=new URL(raw)}catch{return fail()}
 if(u.protocol!=="https:"||u.username||u.password||u.port||!u.hostname.includes(".")||u.hostname.endsWith(".")||u.hostname==="localhost")return fail();
 if(field==="linkedin_url"){
  if(!["linkedin.com","www.linkedin.com","kr.linkedin.com"].includes(u.hostname)||!/^\/in\/[a-z0-9%_-]+\/?$/i.test(u.pathname))return fail();
  u.hostname="www.linkedin.com";u.search="";u.hash="";u.pathname=u.pathname.replace(/\/$/,"");
 }else if(field==="github_url"){
  if(u.hostname!=="github.com"||!/^\/[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?\/?$/i.test(u.pathname)||u.pathname.includes("--")||reservedGithub.has(u.pathname.replace(/^\/|\/$/g,"").toLowerCase()))return fail();
  u.search="";u.hash="";u.pathname=u.pathname.replace(/\/$/,"");
 }else{
  // Blogs must use a domain name, not a local/IP address. No server-side requests.
  if(!/\.[a-z][a-z0-9-]*$/i.test(u.hostname)||/\.(local|localhost|internal|test|invalid|example|onion)$/i.test(u.hostname))return fail();
 }
 if(u.href.length>500)return fail();
 return u.href;
}
export function profileLinkPatch(input,previous={}) {
 const result={};
 for(const field of PROFILE_LINK_FIELDS)if(Object.hasOwn(input,field))result[field]=normalizeProfileLink(field,input[field]);
 if(Object.hasOwn(input,"profile_links_visible")){
  if(typeof input.profile_links_visible!=="boolean")throw Error("온라인 프로필 공개 동의 값이 올바르지 않습니다.");
  result.profile_links_visible=input.profile_links_visible;
 }
 // Old clients never clear stored links or change consent by omitting fields.
 if(result.profile_links_visible===true&&!PROFILE_LINK_FIELDS.some(k=>Object.hasOwn(result,k)?result[k]:previous[k]))result.profile_links_visible=false;
 return result;
}
export function visibleProfileLinks(profile){
 if(profile.profile_links_visible!==true)return {};
 const output={};
 for(const field of PROFILE_LINK_FIELDS){try{const url=normalizeProfileLink(field,profile[field]);if(url)output[field]=url;}catch{/* invalid historical values remain hidden */}}
 return output;
}

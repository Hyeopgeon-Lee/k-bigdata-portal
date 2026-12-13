export function kstDate(now=new Date()){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(now)}
export function kstWeekStart(now=new Date()){const d=new Date(kstDate(now)+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
export function nextRating(current,value){return current===value?0:value}
export function percent(likes,dislikes){const total=Number(likes)+Number(dislikes);return total?Math.round(Number(likes)/total*1000)/10:null}
export function csvCell(value){let text=String(value??"");if(/^[\s]*[=+\-@\t\r]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'}

// Reflow only extracted prose. Keep source arrays immutable and never reflow code or tables.
const marker=/^(?:\d+[.)]\s+|[ㄱ-ㅎ][.)]\s*|[㉠-㉻①-⑳ⓐ-ⓩ]\s+|\(\s*[①-⑳]\s*\)\s*:)/u;
const heading=/^(?:\[(?:보기|표)\](?:\s+.*)?|\[[^\]]+\]$|[A-Za-z가-힣 ]{1,24}:$|(?:C|JAVA|PYTHON|SQL|실행 결과))$/u;
const instructionEnd=/(?:쓰시오|고르시오|나열하시오|채우시오|작성하시오|확인하시오)\./u;
const terminal=/^(?:[A-Za-z]:\\.*>|[$>]\s)/u;
const shortAnswer=/^\(\s*(?:[①-⑳])?\s*\)(?:\s*→|\s+클래스$)/u;
export function formatRoundText(lines){
  const out=[];let group=null,output=false;
  const flush=()=>{if(group){out.push(group);group=null;}};
  const push=(kind,text)=>{flush();group={kind,text};};
  for(const original of lines){
    const line=String(original).trim();
    if(!line){flush();continue;}
    if(output){
      if(heading.test(line)&&/^(?:C|JAVA|PYTHON|SQL)$/.test(line)){output=false;push("heading",line);flush();}
      else if(group?.kind==="output")group.text+="\n"+original;
      else push("output",original);
      continue;
    }
    if(terminal.test(line)){push("output",original);output=true;continue;}
    if(heading.test(line)){
      push("heading",line);flush();
      if(line==="실행 결과")output=true;
      continue;
    }
    if(shortAnswer.test(line)){push("paragraph",line);flush();continue;}
    if(marker.test(line)){
      push(out.length===0&&!group&&/^\d+[.)]\s+/.test(line)?"stem":"item",line);
    }else if(group){
      group.text+=" "+line;
    }else push("paragraph",line);
    if(group?.kind==="stem"){
      const end=group.text.match(instructionEnd);
      if(end){
        const offset=end.index+end[0].length,remainder=group.text.slice(offset).trim();
        group.text=group.text.slice(0,offset);flush();
        if(remainder)push("paragraph",remainder);
      }
    }
  }
  flush();return out;
}

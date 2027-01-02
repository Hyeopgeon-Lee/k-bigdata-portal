// Bank namespace keeps historic coding/SQL and round-based records distinct.
export function mergeLearningOverviews(legacy,rounds){
 const merge=k=>[...(legacy[k]||[]),...(rounds[k]||[])];
 return {count:Number(legacy.count)+Number(rounds.count),recovered:Number(legacy.recovered)+Number(rounds.recovered),
 period:merge('period'),progress:merge('progress'),review:merge('review'),
 recent:merge('recent').sort((a,b)=>Date.parse(b.submitted_at)-Date.parse(a.submitted_at)).slice(0,35)};
}

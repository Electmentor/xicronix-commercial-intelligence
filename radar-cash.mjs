// Omega 19 CASH: explicit inputs, no inferred probabilities or automatic outreach.
export function rankCash(rows, {deadline, today, budgetHours=Infinity}={}) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline||'') || !/^\d{4}-\d{2}-\d{2}$/.test(today||'') || today>deadline) throw new RangeError('Invalid planning window');
 const seen=new Set(), ready=[], review=[];
 for(const row of rows){
  if(!row.id || seen.has(row.id)) continue;
  seen.add(row.id);
  if(row.optOut || ['RESOLVED','DISCARDED','WON','LOST'].includes(row.status)) continue;
  const {probability,netContribution,prospectingCost,hours,expectedPaymentDate}=row;
  const valid=[probability,netContribution,prospectingCost,hours].every(Number.isFinite)&&probability>=0&&probability<=1&&netContribution>=0&&prospectingCost>=0&&hours>0;
  if(!valid || !row.verifiedContact || !row.evidence || !/^\d{4}-\d{2}-\d{2}$/.test(expectedPaymentDate||'') || expectedPaymentDate<today){review.push(row);continue;}
  if(expectedPaymentDate>deadline) continue;
  const expected=probability*netContribution-prospectingCost;
  if(expected>0) ready.push({...row,expected,score:expected/hours});
 }
 ready.sort((a,b)=>b.score-a.score||b.expected-a.expected||String(a.id).localeCompare(String(b.id)));
 let remaining=budgetHours;
 const queue=ready.filter(r=>{if(r.hours>remaining)return false;remaining-=r.hours;return true;});
 return {ready,review,queue,expected:queue.reduce((s,r)=>s+r.expected,0)};
}

// First-sale decision layer, independent of the existing commercial scoring engine.
// Public repository: generic policy only. Internal A.02 and financing records stay private.
export const FIRST_SALE_POLICY_VERSION='1.0-experimental';
const DAY=86400000;
const offers=Object.freeze({
 'RAD-01':{label:'Diagnóstico de laboratorio',requires:['instrumental','competence','siteAccess']},
 'RAD-02':{label:'Taller Arduino',requires:['prototype','schoolAgreement','printedGuides','minimumEnrollment','instructor']},
 'RAD-03':{label:'Kit robot esquiva obstáculos',requires:['prototype','reproducibility','printedGuides','supplier']},
 'RAD-04A':{label:'Diseño conceptual de laboratorio',requires:['designCompetence','siteAccess']},
 'RAD-04B':{label:'Implementación de mobiliario y tecnología',requires:['supplier','technicalLead','warranty']},
 'RAD-05':{label:'Equipamiento CIDEPE bajo pedido',requires:['supplier','landedCost','importCompliance','warranty']}
});
const common=['scope','price','cost','margin','delivery','safety','legal','commercialApproval','profileApproved'];
const integer=v=>Number.isSafeInteger(v)&&v>=0;
export function operationalGate(offerId,context={}){
 const offer=Object.hasOwn(offers,offerId)?offers[offerId]:null;
 const c=context&&typeof context==='object'?context:{};
 const verified=c.verified&&typeof c.verified==='object'?c.verified:{};
 const missing=offer?[...common,...offer.requires].filter(k=>verified[k]!==true):['offer'];
 const f=c.finance||{};
 const keys=['priorOutflowsCents','creditedAdvancesCents','confirmedFreeCashCents','approvedOwnSpendCents'];
 const cashKnown=keys.every(k=>integer(f[k]))&&f.verified===true;
 const uncovered=cashKnown?Math.max(0,f.priorOutflowsCents-f.creditedAdvancesCents):null;
 if(!cashKnown)missing.push('verifiedCash');
 else if(uncovered>f.confirmedFreeCashCents||uncovered>f.approvedOwnSpendCents)missing.push('fundingGap');
 if(f.usesDebt===true&&f.repaymentVerified!==true)missing.push('debtRepayment');
 // Never grants actual authority or creates an order. Credit/investment promises are not inputs.
 return {offerId,version:FIRST_SALE_POLICY_VERSION,status:missing.length?'DISCOVERY_ONLY':'REVIEW_READY',missing,uncoveredCents:uncovered,autoContact:false,autoCommit:false};
}
export function offerHypothesis(row={}){
 const type=String(row.signal_type||'').toUpperCase();
 let id=null;
 // Evidence-specific hypotheses, not validated demand. Never infer an import from budget alone.
 if(/ARDUINO|ROBOTICS|ROBOTICA|STEAM|STEM|MAKER/.test(type))id='RAD-02';
 else if(/CIDEPE|EQUIPMENT_REQUEST|EQUIPMENT_PROCUREMENT/.test(type))id='RAD-05';
 else if(row.lab_status==='EXISTING')id='RAD-01';
 else if(row.lab_status==='PLANNED')id='RAD-04A';
 return id?{id,label:offers[id].label,confirmed:false}:null;
}
const clean=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export function firstSaleReview(rows=[],{now=Date.now(),limit=5}={}){
 if(!Number.isFinite(now)||!Number.isSafeInteger(limit)||limit<0)throw Error('INVALID_REVIEW_OPTIONS');
 const candidates=(rows||[]).filter(r=>r&&r.id&&!r.lead_id&&!['RESOLVED','DISCARDED','PROMOTED_TO_LEAD'].includes(r.workflow_status)&&r.classification!=='DISCARD'&&r.signal_type!=='SYSTEM_TEST'&&r.school_sector!=='PUBLIC')
  .map(r=>{
   const verifiedAt=Date.parse(r.last_verified_at);
   const fresh=Number.isFinite(verifiedAt)&&verifiedAt<=now&&now-verifiedAt<=30*DAY;
   const offer=offerHypothesis(r);
   const local=Number(r.geographic_priority)===1||clean(r.region)==='lima';
   const score=Number.isFinite(Number(r.weighted_score))&&r.weighted_score!=null?Number(r.weighted_score):null;
   return {id:r.id,name:r.institution_name||'Institución por identificar',city:r.city||'',score,local,offer,fresh,
    status:fresh?'DISCOVERY_REVIEW':'REVALIDATE',
    nextAction:!fresh?'Revalidar fuente, necesidad y canal institucional':offer?'Confirmar necesidad y decisor; no prometer entrega':'Investigar necesidad antes de seleccionar oferta',
    capacity:operationalGate(offer?.id,{}),key:clean(r.institution_name)+'|'+clean(r.city)};
  }).sort((a,b)=>Number(!!b.offer)-Number(!!a.offer)||Number(b.local)-Number(a.local)||Number(b.fresh)-Number(a.fresh)||(b.score??-1)-(a.score??-1)||String(a.id).localeCompare(String(b.id)));
 const seen=new Set(),out=[];
 for(const r of candidates){if(out.length>=limit)break;const key=r.key==='|'?String(r.id):r.key;if(seen.has(key))continue;seen.add(key);const {key:_,...safe}=r;out.push(safe);}
 return out;
}

// Scenario-only rent experiment. No production lease, player, web or save changes.
export function createResidentRentAudit({ids,terms={weekly:6,firstDue:900,reserve:8},trials=new Map()}){
 const known=new Set(ids);
 const leases=new Map([...known].map(id=>[id,{residentId:id,id:'audit-rent-'+id,...terms}]));
 function tick(life,minute){
  const day=Math.floor(minute/1440);
  for(const n of life.residents){
   if(!known.has(n.id)||minute<terms.firstDue)continue;
   const old=trials.get(n.id),same=old?.day===day;
   if(same&&(!old.waiting||n.credits<old.threshold))continue;
   const bill=life.director.nextResidentRent(n.id,minute);
   if(!bill?.dueNow||same&&bill.period!==old.period)continue;
   const before=n.credits,settled=life.director.settleResidentRent(n.id,bill.period,minute);
   const last={day,period:bill.period,threshold:bill.amount+bill.reserve,
    waiting:settled?.reason==='funds',paid:!!settled?.ok};
   const events=old?.events||[];
   events.push({minute:Math.floor(minute),period:bill.period,before,after:n.credits,
    charged:settled?.ok?bill.amount:0,reason:settled?.ok?'paid':settled?.reason||'not-settled'});
   trials.set(n.id,{...last,events});
  }
 }
 return {lease:id=>leases.get(id)||null,tick,trials,report:()=>({scope:'Isolated shared-price sensitivity scenario, not live leases or all household expenses.',
  terms:{...terms},people:[...known].map(id=>({id,events:[...(trials.get(id)?.events||[])]}))})};
}

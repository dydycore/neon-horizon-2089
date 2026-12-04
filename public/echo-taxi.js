// The onboard computer only reports this rider's active trip. No bookings,
// retargeting, pilot controls, payments, or details from another rider.
export function echoTaxiBoard(ride,vehicle,readStop,translate){
 if(!ride||ride.owner!=='player'||!vehicle||ride.id!==vehicle.rideId||
 !['aboard','holding','landed'].includes(ride.phase)||typeof readStop!=='function'||typeof translate!=='function')return null;
 const place=readStop(ride.drop,ride)?.label;
 if(typeof place!=='string'||!place.trim())return null;
 const state=translate(ride.phase);
 if(typeof state!=='string'||!state)return null;
 const fare=ride.payment==='included'?'Inclus dans ton pass':
  !Number.isSafeInteger(ride.price)||ride.price<0?'Tarif indisponible':
  ride.price+' cr. · '+({due:'non débités',refunded:'remboursés',charged:'débités',paid:'débités'}[ride.payment]||'voir le reçu');
 const help=ride.phase==='landed'?'Tu es à destination. Attends le signal de dépose.':
  ride.emergency?'Le taxi te conduit vers une zone de dépose sûre.':
  ride.phase==='holding'?'Le taxi attend que la zone de dépose soit libre.':'Je te montre où le taxi va te déposer.';
 return {destination:place,state,fare,help};
}

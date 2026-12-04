// Purely fictional credits. Moving credits does not earn or spend them.
import {SURVIVAL_LIMITS} from './survival.js';
const MAX=SURVIVAL_LIMITS.credits,LIMIT=80;
const bounded=(x,max=MAX)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys;
const signs={deposit:-1,withdraw:1,wallet:0};
export function validatePlayerFinance(s){
 if(!exact(s,'balance,latestWallet,next,rows,version')||s.version!==1||!bounded(s.balance)||!(s.latestWallet===null||bounded(s.latestWallet))||
    !bounded(s.next,1e9)||s.next<1||!Array.isArray(s.rows)||s.rows.length>LIMIT||(s.latestWallet===null&&(s.rows.length!==0||s.balance!==0||s.next!==1)))return false;
 let last=null;
 for(const row of s.rows){
  if(!exact(row,'account,amount,id,kind,minute,wallet')||!Object.hasOwn(signs,row.kind)||!bounded(row.account)||!bounded(row.wallet)||
     !bounded(row.minute,1e8)||!bounded(row.id,s.next-1)||!row.id||
     !Number.isInteger(row.amount)||row.amount===0||Math.abs(row.amount)>MAX||row.kind!=='wallet'&&row.amount<0)return false;
  const change=row.kind==='wallet'?row.amount:signs[row.kind]*row.amount;
  if(!bounded(row.wallet-change)||!bounded(row.account+(row.kind==='wallet'?0:change))||
     last&&(last.id+1!==row.id||last.minute>row.minute||row.wallet-last.wallet!==change||row.account-last.account!==(row.kind==='wallet'?0:-change)))return false;
  last=row;
 }
 return last?last.id+1===s.next&&last.account===s.balance&&last.wallet===s.latestWallet:s.next===1&&s.balance===0;
}
export function createPlayerFinance(saved,{settle}={}){
 const state=validatePlayerFinance(saved)?structuredClone(saved):{version:1,balance:0,latestWallet:null,next:1,rows:[]};
 let busy=false;
 function add(kind,amount,minute,wallet,account){
  state.rows.push({kind,amount,minute,id:state.next++,wallet,account});
  if(state.rows.length>LIMIT)state.rows.shift();
  state.latestWallet=wallet;state.balance=account;
 }
 function observe(wallet,minute){
  if(busy||!bounded(wallet)||!bounded(minute,1e8)||state.next>=1e9||minute<(state.rows.at(-1)?.minute??0))return false;
  if(state.latestWallet===null){state.latestWallet=wallet;return true;}
  if(state.latestWallet!==wallet)add('wallet',wallet-state.latestWallet,minute,wallet,state.balance);
  return true;
 }
 function move(kind,amount,minute,wallet,expectedNext){
  if(busy||!['deposit','withdraw'].includes(kind)||!bounded(amount)||!amount||!bounded(wallet)||!bounded(minute,1e8)||
     state.next>=1e9-1||expectedNext!==state.next||minute<(state.rows.at(-1)?.minute??0))
   return {ok:false,reason:'Montant ou confirmation invalide.'};
  const cash=wallet+signs[kind]*amount,newBalance=state.balance-signs[kind]*amount;
  if(!bounded(cash)||!bounded(newBalance))return {ok:false,reason:'Solde insuffisant ou limite de crédits atteinte.'};
  busy=true;
  try{
   if(settle?.(wallet,cash)!==true)return {ok:false,reason:'Le portefeuille a changé. Vérifie les soldes et réessaie.'};
   if(state.latestWallet===null)state.latestWallet=wallet;
   if(state.latestWallet!==wallet)add('wallet',wallet-state.latestWallet,minute,wallet,state.balance);
   add(kind,amount,minute,cash,newBalance);
   return {ok:true,receipt:structuredClone(state.rows.at(-1))};
  }finally{busy=false;}
 }
 return Object.freeze({observe,move,snapshot:()=>structuredClone(state),get balance(){return state.balance},get next(){return state.next}});
}

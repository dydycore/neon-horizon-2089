// Use the browser's origin-wide exclusive lock, not an expiring wall-clock
// token. A suspended background tab cannot accidentally regain ownership.
export function createWorldSession({locks,key,isCurrent=()=>true,isolated=false}={}){
 let owner=false,releaseLock=null,pending=null;
 async function acquire(){
  if(owner)return 'owned';
  if(pending)return pending;
  if(isolated){owner=true;return 'owned';}
  if(typeof locks?.request!=='function')return 'unsupported';
  const attempt=new Promise(resolve=>{
   let issued=false;
   try{
    const p=locks.request(key,{mode:'exclusive',ifAvailable:true},async lock=>{
     if(!lock){resolve('busy');return;}
     if(!isCurrent()){resolve('stale');return;}
     issued=true;owner=true;
     await new Promise(finish=>{releaseLock=finish;resolve('owned');});
     owner=false;releaseLock=null;
    });
    Promise.resolve(p).catch(()=>{if(!issued)resolve('unsupported');});
   }catch{resolve('unsupported');}
  });
  pending=attempt;
  try{return await attempt;}finally{if(pending===attempt)pending=null;}
 }
 function release(){
  if(!owner)return;
  owner=false;
  const end=releaseLock;releaseLock=null;end?.();
 }
 return {acquire,release,get owned(){return owner;}};
}

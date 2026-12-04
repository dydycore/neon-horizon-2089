// Only an explicit user-provided, recognized YouTube URL can load an embed.
const hosts=new Set(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com','youtube-nocookie.com']);
export function parseYouTubeVideo(input){
 let u;if(typeof input!=='string'||input.length>1200)return null;
 try{u=new URL(input.trim());}catch{return null;}
 if(u.protocol!=='https:'||!hosts.has(u.hostname)||u.username||u.password||u.port)return null;
 let id;
 if(u.hostname==='youtu.be')id=u.pathname.split('/').filter(Boolean).length===1?u.pathname.slice(1):null;
 else if(u.pathname==='/watch')id=u.searchParams.get('v');
 else id=u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})\/?$/)?.[1];
 if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{11}$/.test(id))return null;
 return {id,embed:'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1',watch:'https://www.youtube.com/watch?v='+id};
}

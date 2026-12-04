import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;
try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const s=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const draw=new Function('surfaceMaterialModulation','arrivalCeramicPool','mesh','pixels','w','h','eye','pitch','yaw',cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+
 'softwareRoomLight=1;softwareGodLight=1;drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.03),eye,true,pixels,new Float32Array(w*h),w,h,true,1,false);');
const secondBeards=process.argv[3]==='second-beards',faceReview=process.argv[3]==='face-review',definition=process.argv[3]==='definition',groom=process.argv[3]==='groom',headwear=process.argv[3]==='headwear',placement=process.argv[3]==='placement',second=placement||process.argv[3]==='pass2',baseline=process.argv[4]==='before';
const height=headwear||secondBeards?550:placement?1304:930,board=createCanvas(1080,height),c=board.getContext('2d');
function caption(t,x,y,size,color='#dbe5ec',weight='normal'){c.fillStyle=color;c.font=weight+' '+size+'px sans-serif';c.fillText(t,x,y);}
c.fillStyle='#101a26';c.fillRect(0,0,1080,height);
caption('NÉON HORIZON  /  PERSONNAGES',24,36,14,'#86ecca','bold');
caption(secondBeards?'Théo et Pavel : coiffures et barbes':faceReview?'Visages et coiffures':definition?'Visages et silhouettes':groom?'Coiffures et ligne du front':headwear?'Les casques ont leur propre matière':placement?'Pigment des lèvres ajusté à chaque visage':second?(baseline?'Avant la retouche':'Traits et barbes réajustés'):'Première passe sur les personnages du jeu',24,76,32,'#fff4e9','bold');
caption('Silhouette et gros plan, rendus par le jeu. Les tenues choisies sont conservées.',25,107,16,'#aabfca');
const rows=secondBeards?[['theo','Théo','Barbe blond cendré'],['pavel','Pavel','Barbe châtain clair']]:faceReview?[['yuna','Yuna','Coiffure graphite'],['zara','Zara','Sourcils prune'],['anouk','Anouk','Cheveux auburn'],['rio','Rio','Barbe courte bleu mauve']]:definition?[['diego','Diego','Menton net, buste effilé'],['enzo','Enzo','Barbe bleu nuit, taille marquée'],['finn','Finn','Barbe blond foncé, carrure'],['sol','Sol','Barbe cuivre, silhouette souple']]:groom?[['freya','Freya','Cheveux argentés'],['malik','Malik','Cheveux noir bleuté'],['yuna','Yuna','Coiffure graphite'],['zara','Zara','Cheveux prune']]:headwear?[['nils','Nils','Coque bleu acier'],['lou','Lou','Coque bleu pétrole']]:second?[
 ['axel','Axel','Menton net, graphite et acier'],
 ['kian','Kian','Pommettes et châtain brun'],
 ['lucas','Lucas','Mâchoire et barbe châtain'],
 ['remy','Rémi','Visage et barbe courte brun fumé'],
 ...(placement?[["romy","Romy","Bouche fine, couleur recentrée"],["tao","Tao","Lèvres séparées du menton"]]:[])
]:[
 ['zara','Zara','Mâchoire et arcade, reflets prune'],
 ['alba','Alba','Volume du corps, reflets grenat'],
 ['sol','Sol','Barbe rousse accordée aux cheveux'],
 ['finn','Finn','Reflets et barbe blond foncé']
];
function still(mesh,w,h,angle,r,y,aim){
 const cv=createCanvas(w,h),ctx=cv.getContext('2d'),frame=ctx.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer);
 pixels.fill(0xff30271e);
 draw(surfaceMaterialModulation,arrivalCeramicPool,mesh,pixels,w,h,[Math.sin(angle)*r,y,Math.cos(angle)*r],Math.atan2(aim-y,r),-angle);
 ctx.putImageData(frame,0,0);return cv;
}
for(const [i,[id,name,label]] of rows.entries()){
 const n=characters.find(n=>n.id===id),d=residentCostume(id);
 if(!await d.ready())throw Error('missing rig: '+id);
 const {body}=residentMesh({...n,x:0,z:0,yaw:0,...residentCostumeRender(id),height:d.height,profile:{index:characters.indexOf(n)},plan:{kind:'leisure'},reduceMotion:true},2,2);
 for(let v=0;v<body.length;v+=10){body[v]*=d.width;body[v+1]*=d.height;}
 const x=24+(i%2)*523,y=132+Math.floor(i/2)*374;
 c.fillStyle='#192835';c.fillRect(x,y,506,355);
 c.drawImage(still(body,217,282,.34,1.93,1.03,d.height*.94),x+12,y+12);
 c.drawImage(still(body,252,282,.34,.64,d.height*1.68,d.height*1.68),x+242,y+12);
 caption(name,x+13,y+328,24,'#fff4e9','bold');
 caption(placement&&i<4?'Pigment recentré sur les lèvres':label,x+116,y+328,15,'#aedcd1');
}
caption('Aperçu de la copie locale, non publiée.',24,height-30,15,'#aabfca');
writeFileSync(process.argv[2]||'Neon-Horizon-Personnages-Premiere-Passe.png',board.toBuffer('image/png'));

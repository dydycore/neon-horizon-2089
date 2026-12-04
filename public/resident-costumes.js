import {decodeBergs,decodeBergs64} from './bergs02-mesh.js';
// These dimensions are presentation only: never modify the NPC's timeline,
// route, economy, saved identity or world transform.
const loaders={
 zara:()=>import('./costume-zara-data.js'),
 iris:()=>import('./costume-iris-data.js'),
 nova:()=>import('./costume-nova-data.js'),
 aisha:()=>import('./costume-aisha-data.js'),
 uma:()=>import('./costume-uma-data.js'),
 yuna:()=>import('./costume-yuna-data.js'),
 anouk:()=>import('./costume-anouk-data.js'),
 lila:()=>import('./costume-lila-data.js'),
 romy:()=>import('./costume-romy-data.js'),
 orion:()=>import('./costume-orion-data.js'),
 elio:()=>import('./costume-elio-data.js'),
 sora:()=>import('./costume-sora-data.js'),
 tao:()=>import('./costume-tao-data.js'),
 lyra:()=>import('./costume-lyra-data.js'),
 ada:()=>import('./costume-ada-data.js'),
 miko:()=>import('./costume-miko-data.js'),
 sol:()=>import('./costume-sol-data.js'),
 vega:()=>import('./costume-vega-data.js'),
 nami:()=>import('./costume-nami-data.js'),
 leon:()=>import('./costume-leon-data.js'),
 remy:()=>import('./costume-remy-data.js'),
 axel:()=>import('./costume-axel-data.js'),
 noor:()=>import('./costume-noor-data.js'),
 finn:()=>import('./costume-finn-data.js'),
 ines:()=>import('./costume-ines-data.js'),
 rio:()=>import('./costume-rio-data.js'),
 maya:()=>import('./costume-maya-data.js'),
 oscar:()=>import('./costume-oscar-data.js'),
 selene:()=>import('./costume-selene-data.js'),
 amir:()=>import('./costume-amir-data.js'),
 tess:()=>import('./costume-tess-data.js'),
 hugo:()=>import('./costume-hugo-data.js'),
 enzo:()=>import('./costume-enzo-data.js'),
 hana:()=>import('./costume-hana-data.js'),
 lucas:()=>import('./costume-lucas-data.js'),
 jade:()=>import('./costume-jade-data.js'),
 pavel:()=>import('./costume-pavel-data.js'),
 nils:()=>import('./costume-nils-data.js'),
 kian:()=>import('./costume-kian-data.js'),
 lou:()=>import('./costume-lou-data.js'),
 sacha:()=>import('./costume-sacha-data.js'),
 emma:()=>import('./costume-emma-data.js'),
 diego:()=>import('./costume-diego-data.js'),
 alba:()=>import('./costume-alba-data.js'),
 theo:()=>import('./costume-theo-data.js'),
 freya:()=>import('./costume-freya-data.js'),
 malik:()=>import('./costume-malik-data.js'),
 cora:()=>import('./costume-cora-data.js'),
 ilan:()=>import('./costume-ilan-data.js')
};
export const costumeDesigns=Object.freeze({
 zara:Object.freeze({source:'Topa09',heightCm:169,height:1.69/1.833,width:.96,texture:'pétrole et brocart rose en liserés'}),
 iris:Object.freeze({source:'Topa10',heightCm:164,height:1.64/1.835,width:.91,texture:'tissage végétal'}),
 nova:Object.freeze({source:'Survival08',heightCm:158,height:1.58/1.842,width:.95,texture:'toile et bronze patiné'}),
 aisha:Object.freeze({source:'BillW02 + Survival04',heightCm:153,height:1.53/1.8222,width:0.86,texture:'soie mate et olive poudrée',hair:'cheveux ondulés près des épaules'}),
 uma:Object.freeze({source:"BillW10 + Survival05",heightCm:154,height:1.54/1.892905831336975,width:1.01,texture:'maille indigo et vert minéral',hair:'deux chignons hauts et évasés'}),
 yuna:Object.freeze({source:'BillW01 + Survival10',heightCm:162,height:1.62/1.81776,width:0.94,texture:'coton gaufré vert sauge',hair:'coupe balayée'}),
 anouk:Object.freeze({source:'BillW04 + Survival09',heightCm:156,height:1.56/1.85197,width:1.03,texture:'coton ardoise et argile',hair:'volume sur le dessus'}),
 lila:Object.freeze({source:'BillW06 + Topa03',heightCm:174,height:1.74/1.88209,width:1.04,texture:'velours aubergine et or vieilli',hair:'volume ample'}),
 romy:Object.freeze({source:'BillW08 + Topa08',heightCm:165,height:1.65/1.88088,width:0.945,texture:'maille turquoise et graphite',hair:'coupe asymétrique'}),
 elio:Object.freeze({"source":"Topa01","heightCm":182,"height":0.9905268576488074,"width":0.96,"texture":"satin mat et trame d’onde","hair":"argent graphite"}),
 sora:Object.freeze({"source":"Survival16","heightCm":173,"height":0.9344410921824939,"width":0.93,"texture":"gabardine antipluie sans reflet","hair":"noir encre"}),
 tao:Object.freeze({"source":"Suit06 + Bergs08","heightCm":176,"height":0.9582746200756518,"width":1.08,"texture":"toque, veste et pantalon blancs; tablier long terre cuite","hair":"poivre et sel"}),
 lyra:Object.freeze({"source":"Survival14","heightCm":186,"height":1.0003815266152587,"width":0.92,"texture":"feutre dense à points réfléchissants","hair":"argent froid"}),
 ada:Object.freeze({"source":"Suit09","heightCm":161,"height":0.8785175028614512,"width":0.98,"texture":"popeline mate quadrillée discrète","hair":"noir bleuté"}),
 miko:Object.freeze({"source":"Survival13","heightCm":155,"height":0.84668067372838,"width":0.89,"texture":"nylon ripstop réfléchissant","hair":"bleu acier"}),
 sol:Object.freeze({"source":"Topa05","heightCm":185,"height":0.9988461869533128,"width":1.05,"texture":"twill taché et fils irisés","hair":"cuivre flamboyant"}),
 vega:Object.freeze({"source":"MilitaryA06","heightCm":177,"height":0.9421457921296107,"width":1.11,"texture":"armure souple de toile côtelée","hair":"poivre et sel"}),
 nami:Object.freeze({"source":"BillW02 + Grian04","heightCm":170,"height":1.7/1.8222002983093262,"width":0.95,"texture":"enduit hydrophobe irisé","hair":"bleu lagon"}),
 leon:Object.freeze({"source":"Suit05","heightCm":188,"height":1.0023080054133797,"width":0.92,"texture":"laine sèche et cuivre usé","hair":"blanc acier"}),
 remy:Object.freeze({"source":"Suit06","heightCm":172,"height":0.9344652536338264,"width":0.93,"texture":"lin de papier et bords brunis","hair":"brun fumé"}),
 axel:Object.freeze({"source":"MilitaryA09","heightCm":190,"height":1.0355384177015468,"width":1.16,"texture":"nylon balistique strié","hair":"noir ardoise"}),
 noor:Object.freeze({"source":"Topa06","heightCm":184,"height":1.009982043151773,"width":0.88,"texture":"laine mélangée à fibres bicolores","hair":"noir profond"}),
 finn:Object.freeze({"source":"Survival11","heightCm":191,"height":1.046332940009835,"width":1.06,"texture":"toile cirée reprisée","hair":"blond foncé"}),
 ines:Object.freeze({"source":"BillW07 + Topa07","heightCm":160,"height":1.6/1.8456679582595825,"width":1.09,"texture":"crêpe texturé et doublure claire","hair":"noir bleuté"}),
 rio:Object.freeze({"source":"Bergs10","heightCm":152,"height":0.8249806001340242,"width":0.9,"texture":"denim respirant à carreaux fines","hair":"bleu outremer"}),
 maya:Object.freeze({"source":"BillW05 + Grian06","heightCm":171,"height":1.71/1.856128215789795,"width":1.08,"texture":"patchwork cuir recyclé et toile","hair":"rouge acajou"}),
 oscar:Object.freeze({"source":"Suit08","heightCm":166,"height":0.9092387632046462,"width":1.12,"texture":"coton brossé couleur café","hair":"brun foncé"}),
 selene:Object.freeze({"source":"Topa02","heightCm":180,"height":0.9830590258525961,"width":0.87,"texture":"viscose de nuit ponctuée d’étoiles","hair":"blanc perle"}),
 amir:Object.freeze({"source":"Survival15","heightCm":189,"height":1.0150104201855954,"width":1.13,"texture":"toile à copeaux et daim","hair":"noir profond"}),
 tess:Object.freeze({"source":"BillW09 + Grian09","heightCm":195,"height":1.95/1.8561877012252808,"width":0.99,"texture":"toile à petits chevrons et bandes souples","hair":"blond froid"}),
 hugo:Object.freeze({"source":"Bergs08","heightCm":163,"height":0.8899581545472535,"width":1.04,"texture":"denim plomb et couture couleur bobine","hair":"sel et poivre"}),
 enzo:Object.freeze({"source":"Survival03","heightCm":175,"height":0.9424522869501935,"width":0.98,"texture":"nylon à motif de circuit partiellement réfléchissant","hair":"bleu nuit"}),
 hana:Object.freeze({"source":"BillW04 + MilitaryA04","heightCm":168,"height":1.68/1.8205485343933105,"width":0.91,"texture":"ripstop fin et maille microperforée","hair":"noir encre"}),
 lucas:Object.freeze({"source":"Suit07","heightCm":181,"height":0.9814985920099508,"width":0.91,"texture":"flanelle sourde et bords mats","hair":"châtain profond"}),
 jade:Object.freeze({"source":"Grian10","heightCm":187,"height":1.0249602476935984,"width":1.08,"texture":"twill graphique, trame de signalisation","hair":"noir ardoise"}),
 pavel:Object.freeze({"source":"Suit04","heightCm":193,"height":1.044235775842309,"width":1.13,"texture":"jacquard à damier désaxé","hair":"châtain clair"}),
 nils:Object.freeze({"source":"Survival18","heightCm":159,"height":0.8634030444238867,"width":0.99,"texture":"membrane coupe-vent bleue, toucher toile","hair":"argent graphite"}),
 kian:Object.freeze({"source":"Bergs07","heightCm":178,"height":0.9743308110481372,"width":1.15,"texture":"canvas de vélo et laiton brossé","hair":"châtain foncé"}),
 lou:Object.freeze({"source":"MilitaryA08","heightCm":183,"height":0.9876590852227459,"width":1.07,"texture":"ruban de sécurité perforé et doublure antiabrasion","hair":"bleu acier"}),
 sacha:Object.freeze({"source":"Survival17","heightCm":192,"height":1.0078250745381117,"width":0.99,"texture":"sergé non poussiéreux et texture pixel mate","hair":"noir profond"}),
 emma:Object.freeze({"source":"Bergs05","heightCm":194,"height":1.060990552012011,"width":1.12,"texture":"textile solaire microtissé","hair":"blond doré"}),
 diego:Object.freeze({"source":"Bergs03","heightCm":151,"height":0.8236914647347562,"width":1.0,"texture":"toile optique sans reflet","hair":"châtain profond"}),
 alba:Object.freeze({"source":"Survival12","heightCm":157,"height":0.8467456765900327,"width":1.19,"texture":"coton damassé rose framboise","hair":"rouge grenat"}),
 theo:Object.freeze({"source":"Survival02","heightCm":150,"height":0.8170108119393296,"width":0.92,"texture":"tissu à modules polygonaux","hair":"blond cendré"}),
 freya:Object.freeze({"source":"Survival20","heightCm":196,"height":1.0691071345925993,"width":1.01,"texture":"molleton à grain glacé","hair":"blanc perle"}),
 malik:Object.freeze({"source":"Bergs06","heightCm":198,"height":1.0741903058106081,"width":1.18,"texture":"cuir granuleux et toile antiétincelle","hair":"noir encre"}),
 cora:Object.freeze({"source":"BillW03 + Topa04","heightCm":197,"height":1.97/1.8188021183013916,"width":1.1,"texture":"patchwork de voyage rose poussière","hair":"rouge acajou"}),
 ilan:Object.freeze({"source":"Survival06","heightCm":199,"height":1.073919124472217,"width":0.97,"texture":"tissage réflecteur à lignes d’aurore","hair":"gris lune"}),
 orion:Object.freeze({source:"Survival01",heightCm:179,height:1.79/1.8390416787297,width:1.04,texture:"combinaison aviation marine, passailles ambre",hair:"gris lunaire"})
});
async function decodeCostume({mesh64,meshGzip64,nativeHeadStart=null},id){
 if(mesh64)return decodeBergs64(mesh64,id,nativeHeadStart);
 const encoded=Uint8Array.from(atob(meshGzip64),c=>c.charCodeAt(0));
 const stream=new Blob([encoded]).stream().pipeThrough(new DecompressionStream('gzip'));
 return decodeBergs(await new Response(stream).arrayBuffer(),id,nativeHeadStart);
}
const states=new Map();
for(const [id,preset]of Object.entries(costumeDesigns)){
 let rig=null,pending=null,failed=false;
 const ready=()=>{
  if(rig||failed)return Promise.resolve(rig);
  if(!pending)pending=loaders[id]().then(asset=>decodeCostume(asset,id)).then(value=>rig=value).catch(()=>{failed=true;return null;});
  return pending;
 };
 states.set(id,Object.freeze({...preset,ready,mesh(){if(!rig&&!failed)void ready();return rig;}}));
}
export function residentCostume(id){return states.get(id)||null;}

// One authored mesh per person, regardless of distance or graphics mode.
export function residentCostumeRender(id){
 if(id==='kael')return {costumeRig:null,fullBergs:true,pending:false};
 const design=residentCostume(id),costumeRig=design?.mesh()??null;
 return {costumeRig,fullBergs:false,pending:!!design&&!costumeRig};
}

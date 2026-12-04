// Small local vector studies, not photographs or requests to an image API.
// Only stable resident IDs are saved; SVG bytes are derived on display.
const descriptors=Object.freeze({
 nova:'Plan d’une maison-souvenir',iris:'Coupe d’une forêt sur les toits',orion:'Étude du balisage de nuit',elio:'Partition des bruits du métro',
 sora:'Carte des objets rendus',tao:'Fiche du bouillon des toits',lyra:'Carte du ciel à travers les tours',kael:'Robot-jardinier démonté',
 ada:'Plan de l’ancienne gare',miko:'Carte d’une tournée solidaire',sol:'Nuancier de la fresque des saisons',vega:'Croquis d’un banc hors du passage',
 nami:'Circuit d’eau des terrasses',leon:'Coupe de l’horloge lente',zara:'Étude de veste réparable',remy:'Index des futurs possibles',
 yuna:'Carillon pour les racines',axel:'Coupe d’un rail suspendu',lila:'Décor pour un conte de minuit',noor:'Étude d’ombres pour un refuge',
 finn:'Portrait d’une graine oubliée',ines:'Carte des besoins du voisinage',rio:'Parcours pour débuter sans se gêner',maya:'Éclaté d’une lampe réparable',
 oscar:'Étiquette de café de céréales',selene:'Planche de constellations inventées',amir:'Banc réparable, vue éclatée',tess:'Carte des rafales entre les tours',
 hugo:'Plan d’un cinéma itinérant',anouk:'Pot réglant son propre arrosage',enzo:'Schéma d’une enseigne lumineuse',hana:'Abri pour pollinisateurs',
 lucas:'Carte de restauration du son',jade:'Maquette d’une passerelle accessible',pavel:'Position pour un tournoi, première étude',aisha:'Planche des notes de pluie',
 nils:'Étude d’un front de tempête',romy:'Trajectoires d’un ballet de drones',kian:'Maquette de nacelle de taxi démontable',lou:'Plan des galeries sous Aurora',
 sacha:'Comparatif de deux restaurations',emma:'Patron d’un auvent en fibre solaire',diego:'Étude des reflets dans la rue',alba:'Carte d’une fête de voisinage',
 theo:'Écran d’une énigme de lumière',freya:'Planche de traces des glaces',malik:'Montage d’un support d’antenne',cora:'Étude de couture visible',ilan:'Carte d’un point de vue à l’aube',uma:'Schéma d’un choix technologique'
});
const look={
 atelier:'construction',jardin:'bota',gare:'route',place:'place',archives:'trace',cafe:'recette',observatoire:'route',fabrique:'construction',galerie:'place',marche:'bota'
};
const textile=new Set(['zara','emma','cora']),sound=new Set(['elio','lucas','yuna']);
const unsafe=/[<>&"']/g;
const safe=t=>String(t??'').replace(unsafe,c=>({ '<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const known=id=>typeof id==='string'&&Object.hasOwn(descriptors,id);
const hue=(id,k)=>[...id].reduce((v,c)=>Math.imul(v+c.charCodeAt(0),31)>>>0,k)%360;
const clamp=(n)=>Math.round(Math.min(1,Math.max(0,n))*255);
function strokes(kind,s){
 const line=d=>'<path d="'+d+'" />';
 switch(kind){
 case 'textile':return line('M191 67 L170 83 L136 98 99 165 141 186 156 162 161 268 277 268 282 162 300 186 342 165 302 98 265 83 249 67 Q219 106 191 67 Z M218 103 L215 267 M170 83 L161 120 M266 83 L280 120 M173 195 H201 V218 H173 Z')+line('M217 77 Q225 83 241 75 M176 251 H268');
 case 'bota':return line('M222 260 Q221 192 222 99 M222 160 Q174 91 118 128 Q152 190 222 160 M222 194 Q258 137 329 144 Q294 205 222 194 M222 126 Q203 84 245 55 Q267 107 222 126 M181 261 Q211 243 231 261 M221 261 189 281 M227 265 269 282');
 case 'route':return line('M84 250 Q151 232 185 198 T227 155 Q278 103 355 83 M84 220 Q154 202 188 170 T229 124 Q275 83 347 55 M149 222 L159 207 168 216 M213 167 L224 151 232 163 M288 115 L298 101 308 109 M100 218 L106 246 M344 57 L362 81')+'<circle cx="225" cy="153" r="13" />';
 case 'trace':return line('M100 72 H346 V257 H100 Z M133 115 H310 M133 142 H277 M133 169 H292 M133 197 H245 M133 224 H168 M184 224 H233 M256 224 H311')+'<circle cx="313" cy="210" r="18" />';
 case 'recette':return line('M107 151 H330 Q313 247 220 254 Q127 247 107 151 Z M124 185 Q224 218 315 183 M164 134 Q143 114 171 95 M223 131 Q241 112 221 90 M278 132 Q263 113 296 92 M130 268 H310')+'<circle cx="222" cy="192" r="12" />';
 case 'sound':return [0,1,2].map((i)=>line('M91 '+(104+i*59)+' C143 '+(36+i*59)+' 155 '+(172+i*59)+' 207 '+(105+i*59)+' S266 '+(37+i*59)+' 296 '+(105+i*59)+' T358 '+(110+i*59))).join('');
 case 'place':return line('M101 243 V119 L223 63 350 123 V244 M101 119 L223 161 350 123 M223 161 V260 M133 244 V152 L195 174 V244 M255 246 V177 L319 156 V246 M95 265 H355 M277 215 H326 M289 215 V247');
 default:return line('M95 167 L220 92 350 164 219 239 95 167 Z M95 167 V198 L218 273 350 193 V164 M219 239 V273 M142 166 L220 120 306 165 219 213 142 166 Z M220 120 V156 L271 186 M220 156 176 183 M115 126 L177 90 M262 89 L318 118')+'<circle cx="220" cy="164" r="21" />';
 }
}
export function residentArtwork(resident){
 const id=resident?.id;if(!known(id))return null;
 const kind=textile.has(id)?'textile':sound.has(id)?'sound':look[resident.profile?.work]||'construction';
 const title=descriptors[id].replace('**',''),dr=hue(id,13),second=hue(id,61);
 const primary=Array.isArray(resident.color)&&resident.color.length>=3&&resident.color.slice(0,3).every(Number.isFinite)?'rgb('+resident.color.slice(0,3).map(clamp).join(',')+')':'hsl('+dr+' 68% 68%)';
 const texture=(dr%7)+4,rule=56+second%32;
 let marks='';
 for(let i=0;i<texture;i++){const x=74+i*(294/(texture-1));marks+='<path d="M'+x+' 74 V277" />';}
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 328" role="img"><title>'+safe(title)+'</title>'+
 '<rect width="440" height="328" rx="12" fill="#102230"/><rect x="22" y="21" width="396" height="286" rx="8" fill="none" stroke="'+primary+'" opacity=".65"/>'+
 '<g fill="none" stroke="#7796a9" opacity=".29" stroke-width=".6">'+marks+'<path d="M53 '+rule+' H386 M53 278 H386"/></g>'+
 '<g fill="none" stroke="'+primary+'" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" transform="translate('+((dr%13)-6)+' '+((second%11)-5)+')">'+strokes(kind,dr)+'</g>'+
 '<g fill="none" stroke="hsl('+second+' 57% 72%)" stroke-width="1.7"><path d="M34 63 H'+(62+dr%34)+' M354 259 H400 M410 274 V248" /><circle cx="'+(326+second%65)+'" cy="51" r="'+(3+dr%8)+'"/></g>'+
 '<text x="35" y="50" font-family="monospace" font-size="12" fill="#bfd5d9">AURORA / ÉTUDE '+String(dr).padStart(3,'0')+'</text><text x="35" y="295" font-family="sans-serif" font-size="14" fill="#eefaff">'+safe(title)+'</text></svg>';
 return {id,title,maker:resident.name||id,image:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),kind};
}
export function validateResidentArt(saved,isResident=known){
 return saved?.version===1&&Object.keys(saved).sort().join(',')==='ids,version'&&Array.isArray(saved.ids)&&saved.ids.length<=50&&
  new Set(saved.ids).size===saved.ids.length&&saved.ids.every(id=>known(id)&&isResident(id));
}
export function createResidentArt(residents,saved){
 const people=new Map(residents.map(n=>[n.id,n])),ids=new Set(validateResidentArt(saved,id=>people.has(id))?saved.ids:[]);
 return Object.freeze({get:id=>residentArtwork(people.get(id)),has:id=>ids.has(id),receive(id){const art=residentArtwork(people.get(id));if(!art)return null;ids.add(id);return art;},
  albums:()=>[...ids].reverse().map(id=>residentArtwork(people.get(id))),snapshot:()=>({version:1,ids:[...ids]})});
}

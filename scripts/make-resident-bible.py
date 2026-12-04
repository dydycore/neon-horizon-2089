from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageOps
from html import escape
import subprocess,json,os,re,sys
S=os.environ.get('NEON_GAME_DIR',str(__import__('pathlib').Path(__file__).resolve().parent.parent))
O=os.environ.get('NEON_PDF_OUT','/workspace/shared/Neon-Horizon-bible-integrale-des-50-habitants-God.pdf')
js="""
import {characters} from './characters.mjs';
import {getCharacterLifeProfile,getCognitiveProfile,getLoreProfile,getDialoguePacing} from './lore.mjs';
import {LIFE_PROFILES,PLACES} from './simulation.mjs';
import {RESIDENT_GOAL_CATALOG as goals} from './public/resident-goal-catalog.js';
import {RESIDENT_GOAL_ADDITIONS as additions} from './public/resident-goal-additions.js';
import {RESIDENT_CIVIC_CONTRIBUTIONS as civic} from './public/resident-civic-contributions.js';
import {CIVIC_PATHS} from './public/city-contribution-paths.js';
const full=id=>({short:[goals[id][0],...additions[id].short],medium:[goals[id][1],additions[id].medium],long:[goals[id][2]]});
console.log(JSON.stringify({places:PLACES,people:characters.map(c=>({id:c.id,name:c.name,role:c.role,personality:c.personality,age:c.age,
profile:getCharacterLifeProfile(c.id),mind:getCognitiveProfile(c.id),lore:getLoreProfile(c.id),pace:getDialoguePacing(c.id),
routine:LIFE_PROFILES[c.id],goals:full(c.id),civic:civic[c.id],path:CIVIC_PATHS[c.id]}))}));
"""
DATA=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=S))
history={m.group(2):int(m.group(1)) for m in re.finditer(r'^\| PNJ-\d+ \| (\d+) \| `([a-z]+)`',open(S+'/docs/habitants-pdf-v80.md').read(),re.M)}
assert len(history)==50
baseline=json.loads(subprocess.check_output(['node','scripts/export-resident-reference.mjs'],cwd=S))
BASE={row['id']:row for row in baseline['residents']}
FEARS=json.load(open(S+'/docs/references-god/craintes-de-reference.json'))
assert set(FEARS)==set(BASE)
PORTRAITS=os.environ.get('NEON_FACE_DIR')
assert len(BASE)==50
P=sorted(DATA['people'],key=lambda p:''.join(x for x in __import__('unicodedata').normalize('NFD',p['name'].casefold()) if not __import__('unicodedata').combining(x)))
assert len(P)==50 and all(len(p['goals']['short']) in (3,4) and len(p['goals']['medium'])==2 and len(p['goals']['long'])==1 for p in P)
G=[g for p in P for plans in p['goals'].values() for g in plans]
assert len(set(g['title'] for g in G))==len(G)
A=sum(len(g['steps']) for g in G)
assert os.environ.get('NEON_PDF_PRECHECK')=='1' or os.environ.get('NEON_PDF_LAYOUT_SAMPLE')=='1' or all(p.get('civic') for p in P)
for a,b in [('Body','DejaVuSans'),('Bold','DejaVuSans-Bold'),('Title','DejaVuSansCondensed-Bold'),('Italic','DejaVuSerif-Italic')]:
 pdfmetrics.registerFont(TTFont(a,'/usr/share/fonts/truetype/dejavu/'+b+'.ttf'))
W,H=letter
INK=HexColor('#122538'); PAPER=HexColor('#F1F5F5'); MID=HexColor('#4A626E'); DARK=HexColor('#102939'); D2=HexColor('#153747')
LINE=HexColor('#CCDADD'); LIGHT=HexColor('#AEC8D1'); TEAL=HexColor('#6FEACB'); GLOW=HexColor('#FFE3A8')
COL=[HexColor('#077A68'),HexColor('#1F5D88'),HexColor('#8B511B')]
PALE=[HexColor('#E0F3EC'),HexColor('#E3EEF6'),HexColor('#FBEDDB')]
MOD={'access':'repères d’accessibilité','archive':'comparaison de relevés','repair':'diagnostic sur banc-école'}
TAGS={'visit':'REPÉRAGE','practice':'PRATIQUE','study':'FORMATION'}
C=canvas.Canvas(O,pagesize=letter,pageCompression=1)
C.setTitle('Néon Horizon 2089 | La bible des 50 habitants')
C.setAuthor('Néon Horizon • Aurora 2089')
C.setSubject('Parcours élargis, plans en parallèle et contributions des 50 habitants à Aurora')
C.setCreator('Cahier de conception • parcours élargis')
N=706
def rect(x,y,w,h,color,r=0):
 C.setFillColor(color)
 if r:C.roundRect(x,H-y-h,w,h,r,stroke=0,fill=1)
 else:C.rect(x,H-y-h,w,h,stroke=0,fill=1)
def ln(x,y,x2,y2,c=LINE,weight=.55):
 C.setStrokeColor(c);C.setLineWidth(weight);C.line(x,H-y,x2,H-y2)
def txt(x,y,val,size=10,font='Body',color=INK,align='left'):
 C.setFont(font,size); C.setFillColor(color)
 getattr(C,{'left':'drawString','right':'drawRightString','center':'drawCentredString'}[align])(x,H-y-size*.84,str(val))
def p(x,y,w,val,size=10,font='Body',color=INK,lead=None,raw=False):
 q=Paragraph(val if raw else escape(str(val)),ParagraphStyle('p',fontName=font,fontSize=size,leading=lead or size*1.29,textColor=color,splitLongWords=0))
 _,h=q.wrap(w,900);q.drawOn(C,x,H-y-h);return h
def link(name,x,top,w,h): C.linkRect('',name,(x,H-top-h,x+w,H-top),relative=0,thickness=0)
def header(n,label):
 rect(0,0,W,H,PAPER)
 txt(36,19,'NÉON / HORIZON 2089',9,'Bold',INK)
 txt(576,19,label,9,'Bold',MID,'right')
def foot(n,show_index=True,phase_link=None):
 ln(36,757,576,757);txt(36,770,'AURORA   /   CAHIER DES HABITANTS',8,'Bold',MID)
 if phase_link:
  target,label=phase_link
  txt(243,770,label,8,'Bold',COL[0]);link(target,240,761,96,24)
 if show_index:
  txt(343,770,'Sommaire',8,'Bold',COL[0]);link('index-a',340,761,78,24)
  txt(428,770,'Mode d’emploi',8,'Bold',COL[0]);link('system',426,761,98,24)
 txt(576,768,f'{n:02d} / {N}',9,'Bold',INK,'right')
def portrait(who,x,y,w,h):
 src=f"{PORTRAITS}/{who['id']}.png" if PORTRAITS else f"{S}/public/portraits/{who['id']}.webp"
 im=Image.open(src).convert('RGB')
 out=ImageOps.fit(im,(200,262) if w in (88,94) else (int(w*2),int(h*2)),Image.Resampling.LANCZOS,centering=(.5,.46))
 path=C.beginPath();path.roundRect(x,H-y-h,w,h,9);C.saveState();C.clipPath(path,stroke=0)
 rect(x,y,w,h,D2)
 C.drawImage(ImageReader(out),x,H-y-h,w,h,mask='auto');C.restoreState()
def heading(x,y,k,title,desc=None):
 txt(x,y,k,9,'Bold',COL[0]);txt(x,y+21,title,35,'Title')
 if desc:p(x,y+67,530,desc,11,'Body',MID)
def reserve(steps):
 k={s['kind'] for s in steps}
 parts=[]
 if 'visit'in k: parts.append('accès au lieu')
 if 'practice'in k:parts.append('poste et matériel accessibles')
 if 'study'in k:parts.append('créneau, binôme ou terminal libre')
 return ' ; '.join(parts)+'.'
def milestone(g):
 s=g['steps'][-1];k=s['kind'];l=s['label']
 if k=='study':return 'Test du module réussi et bilan conservé. Cela ne valide pas à lui seul le projet complet.'
 if k=='visit':return 'Présence sur place. Une vérification ou un accord évoqués restent à confirmer séparément.'
 if re.search('esquiss|dessin|plan|tracé|carte|dossier|ébauch|fiche|liste|class|notes|calcul|registre|relevé',l,re.I):
  return 'Une trace consultable de ce travail, datée et liée au poste. Un passage au poste ne suffit pas.'
 if re.search('essai|test|compar|vérif|diagnos|ajust',l,re.I):
  return 'Un résultat comparé à une mesure ou à un critère. La pratique seule n’établit pas la réussite.'
 if re.search('jou|jeu|arcade|borne',l,re.I):
  return 'Une partie jouable ou un essai de borne enregistré. Pas de sortie fictive.'
 return 'Une trace du geste ou du résultat propre au projet, au-delà de la seule présence au poste.'
# Couverture
C.bookmarkPage('cover');C.addOutlineEntry('Couverture','cover',0)
rect(0,0,W,H,DARK);rect(36,30,44,4,TEAL)
txt(36,45,'AURORA   /   DOSSIERS DE VIE',10,'Bold',LIGHT)
txt(36,89,'NÉON HORIZON',51,'Title',white)
txt(36,148,'2089',44,'Title',TEAL)
txt(36,224,'La bible des 50 habitants',28,'Title',white)
p(38,269,505,'Référence principale de God pour les habitants d’Aurora. Rêves, relations, voix et projets sont reliés à la vie du quartier. Les faits de la partie restent dans son journal : ce cahier ne transforme jamais une ambition en action accomplie.',13,'Body',LIGHT)
for i,(v,label) in enumerate([('50','PORTRAITS DU JEU'),(str(len(G)),'PLANS DISTINCTS'),(str(A),'ÉTAPES ORDONNÉES')]):
 x=38+i*184
 txt(x,338,v,27,'Title',TEAL);txt(x,373,label,8.5,'Bold',white)
for i,id in enumerate(['nova','tao','sora','orion','rio']):
 who=next(p for p in P if p['id']==id); x=35+i*110
 portrait(who,x,413,102,176);txt(x+51,603,who['name'],9,'Bold',LIGHT,'center')
rect(35,655,232,44,TEAL,6);txt(151,670,'Ouvrir le sommaire',12,'Bold',DARK,'center');link('index-a',35,655,232,44)
txt(36,752,'RÉFÉRENCE DE GOD 01   /   ÉDITION INTÉGRALE  /   1 DÉCEMBRE 2026',8,'Bold',LIGHT)
C.showPage()
# Deux index
for part in range(2):
 n=part+2; name=['index-a','index-b'][part]
 C.bookmarkPage(name);C.addOutlineEntry('Sommaire • '+('première partie' if part==0 else 'suite'),name,0)
 header(n,'SOMMAIRE   /   '+str(part+1)+' SUR 2')
 heading(36,58,'RÉPERTOIRE','Trouver un habitant','Sélectionne un visage ou un nom pour ouvrir sa fiche.')
 for j,who in enumerate(P[part*25:(part+1)*25]):
  i=part*25+j;col=j//13;row=j%13;x=36+col*277;y=153+row*44.5
  portrait(who,x,y,30,33);txt(x+41,y+1,who['name'],12,'Bold')
  h=p(x+41,y+16,191,who['role'],8.3,'Body',MID,9.7);assert h<=19.6
  txt(x+256,y+5,f'{i*14+6:02d}',9,'Bold',COL[0],'right')
  ln(x,y+38,x+257,y+38);link(who['id'],x,y,257,39)
 target='index-b' if part==0 else 'index-a'; label='Suite du sommaire' if part==0 else 'Début du sommaire'
 txt(576,737,label,9,'Bold',COL[0],'right');link(target,448,730,128,25)
 foot(n,False);C.showPage()
# Système
def block(x,y,w,k,label,body):
 rect(x,y,w,122,white,8);txt(x+13,y+12,k,8,'Bold',COL[0]);p(x+13,y+31,w-26,label,13,'Bold')
 assert p(x+13,y+52,w-26,body,9.25,'Body',MID,11.5)<=69
C.bookmarkPage('system');C.addOutlineEntry('Mode d’emploi • objectifs et preuves','system',0)
header(4,'MODE D’EMPLOI')
heading(36,58,'DE LA PETITE VOIX À LA PREUVE','Une ville qui avance','Le personnage part de ce qu’il aime, de ce qu’il sait faire et de ce qui l’inquiète. Le plan complet décrit des possibilités de conception : il ne donne aucune connaissance magique au personnage.')
block(36,179,260,'01   /   INTENTION','Un pas à la fois','Les petits buts avancent en parallèle : si une visite est bloquée, l’habitant peut pratiquer ou chercher une autre rencontre. Sa petite voix suggère un seul prochain pas à la fois.')
block(316,179,260,'02   /   CONDITIONS','Le monde décide aussi','Une destination doit être réelle. Horaires, besoins, déplacements et matériel passent avant le progrès. Une discussion ne rend pas soudainement disponible un objet, un poste ou une autre personne.')
block(36,317,260,'03   /   FORMATION','Apprendre à deux','Un mentor travaille avec un élève. Le dialogue montre la question, l’essai, la correction et le test de l’élève. Le mentor retient un retour pédagogique; il ne reçoit pas la compétence de l’élève.')
block(316,317,260,'04   /   AUTRE VOIE','Un terminal, pas un faux prof','Si aucun mentor n’est disponible, le terminal de l’école est la voie proposée. Phases et test à conserver séparément. Un cours mobile ou à domicile est une extension à construire, pas un acquis.')
block(36,455,260,'05   /   CONTINUITÉ','Reprendre sans inventer','God vérifie les conditions. L’Angel repère un fil ou une étape en attente. Ils gardent la trace des progrès réels; ils ne forcent ni rencontre, ni accord, ni résultat.')
block(316,455,260,'06   /   RÉSULTAT','Une preuve pour chaque pas','Visite : présence. Pratique : activité observée au poste. Échange : conversation à deux réellement terminée. Formation : test réussi. Un résultat final peut exiger une preuve supplémentaire.')
rect(36,615,540,103,D2,8)
txt(50,630,'COMMENT LIRE LES FICHES',10,'Bold',TEAL)
p(50,650,508,'Cette édition remplace les versions abrégées. Le calendrier complet couvre les jours 1 à 30. Le logement, l’argent et l’inventaire viennent d’une nouvelle partie isolée. La partie réelle reste la source des changements et les adresses n’ouvrent aucun accès.',10,'Body',white,14)
foot(4);C.showPage()
# Feuille chantier
C.bookmarkPage('extensions');C.addOutlineEntry('Chantiers • possibilités du jeu','extensions',0)
header(5,'CHANTIERS DE CONCEPTION')
heading(36,58,'CAPACITÉS À ÉTENDRE','Ce qu’Aurora peut devenir','Les fiches précisent aussi ce que chaque habitant apporte aux autres : au travail, par entraide ou dans la vie du quartier.')
block(36,166,260,'SOCLE RÉUTILISABLE','Lieux et gestes','Les lieux, les déplacements, des postes et le centre Les Repères existent dans les sources du jeu. Les modules couvrent accessibilité, comparaison de relevés et réparation; ce n’est pas un catalogue universel.')
block(316,166,260,'À CONSTRUIRE','Objets qui laissent une trace','Une esquisse, une recette, une semence testée ou une maquette devraient devenir des objets consultables avec provenance, révision et résultat. La pratique au poste ne valide pas ces livrables.')
block(36,303,260,'À CONSTRUIRE','Apprentissages plus larges','Donner aux métiers leurs exercices, ressources, barèmes et preuves. Orion peut déjà préparer des trajets; un cours complet de pilotage demanderait simulateur, instructeur, examen et qualification.')
block(316,303,260,'PROTOTYPE → ATELIER','Créer un jeu dans le jeu','Il existe une borne et un prototype de jeu de signaux. Suite : éditeur à blocs, règles permises, objets à trouver, objectif et fin; test local puis publication sur une borne autorisée.')
block(36,440,260,'LIMITES DE L’ÉDITEUR','Liberté dans le jeu','Le personnage peut combiner les règles et ressources permises d’Aurora, sans accès libre au système de l’appareil. Borner la durée et la taille des créations; tester et annuler une version défectueuse.')
block(316,440,260,'TESTS DE BOUT EN BOUT','Vérifier le lendemain','Vérifier que l’habitant arrive, apprend ou pratique, garde une trace, puis peut reprendre après une interruption. Si une exigence manque, le dossier reste ouvert plutôt que de déclarer le but atteint.')
rect(36,601,540,111,D2,8)
txt(50,615,'ORDRE QUE JE RECOMMANDE',10,'Bold',TEAL)
p(50,636,505,'1. Vérifier les déplacements et la reprise sur plusieurs habitants. 2. Relier les plans aux vrais exercices et livrables de métier. 3. Ouvrir l’atelier de création quand un premier jeu peut être construit, testé, publié puis rejoué sur une borne.',10.5,'Body',white,15)
foot(5);C.showPage()
# Fiches individuelles ; deux pages, une pour le quotidien, l'autre pour les projets.
names={who['id']:who['name'] for who in P}
def requirements(steps):
 k={s['kind'] for s in steps}
 labels={'visit':'accès au lieu','practice':'poste accessible','study':'créneau + mentor ou terminal','contact':'personne présente et disponible','activity':'activité et matériel disponibles'}
 return ' ; '.join(v for x,v in labels.items() if x in k)+'.'
def evidence(g):
 sl=g['steps'][-1]
 if sl['kind']=='contact':return 'Un échange à deux, au bon endroit. Ni accord ni amitié présumés.'
 if sl['kind']=='activity':return 'Une activité réellement terminée et enregistrée.'
 return milestone(g)
def card_content(g,n,group):
 steps=[]
 for j,s in enumerate(g['steps']):
  place=DATA['places'][s['place']]['name']
  sub=[place]
  if s['kind']=='study' and s.get('module') in MOD: sub.append(MOD[s['module']])
  if s.get('partner') in names: sub.append('avec '+names[s['partner']])
  steps.append(escape(s['label'])+' <font color="#4A626E">· '+escape(' · '.join(sub))+'</font>')
 return steps
def measure(w,content,size,font,lead,raw=False):
 return Paragraph(content if raw else escape(content),ParagraphStyle('measure',fontName=font,fontSize=size,leading=lead,splitLongWords=0)).wrap(w,900)[1]
def card(x,y,w,g,n,group):
 steps=card_content(g,n,group)
 req='<font face="Bold">Conditions :</font> '+escape(requirements(g['steps']))
 proof='<font face="Bold">Preuve visée :</font> '+escape(evidence(g))
 h=24+measure(w-28,g['title'],13,'Title',14.8)+sum(measure(w-47,t,9.45,'Body',12,True)+2 for t in steps)+measure(w-28,req,8.65,'Body',11,True)+measure(w-28,proof,8.65,'Body',11,True)+20
 rect(x,y,w,h,white,7);rect(x,y+5,3,h-10,COL[group],1)
 tag=['COURT TERME','MOYEN TERME','LONG TERME'][group]
 txt(x+13,y+8,tag+'   /   '+str(n),8,'Bold',COL[group])
 sy=y+21+p(x+13,y+21,w-28,g['title'],13,'Title',INK,14.8)+4
 for j,desc in enumerate(steps):
  txt(x+13,sy+1,f'{j+1:02d}',8,'Bold',COL[group])
  sy+=p(x+32,sy,w-47,desc,9.45,'Body',INK,12,True)+2
 sy+=3
 sy+=p(x+13,sy,w-28,req,8.65,'Body',MID,11,True)+1
 sy+=p(x+13,sy,w-28,proof,8.65,'Body',MID,11,True)
 assert sy<=y+h-8,(g['title'],sy,y+h)
 return h
for i,who in enumerate(P):
 n=i*14+6; verified_entries=set(); C.bookmarkPage(who['id']); C.addOutlineEntry(who['name'],who['id'],0)
 header(n,f'FICHE {i+1:02d}   /   QUOTIDIEN')
 rect(36,40,540,154,DARK,9);portrait(who,48,50,94,123)
 txt(95,178,'RENDU DU MODÈLE DU JEU',6.8,'Bold',LIGHT,'center')
 x=155
 txt(x,53,f"{who['age']} ANS   /   AURORA",8,'Bold',TEAL)
 txt(x,68,who['name'],27,'Title',white)
 y=99+p(x,99,400,who['role'],12,'Bold',white,14)+3
 routines=who['routine'];prof=who['profile']
 facts=[('Travail',DATA['places'][routines['work']]['name']),('Caractère',who['personality']),('Passion',prof['passion']),('Principe',prof['values'])]
 for k,v in facts:
  y+=p(x,y,405,'<font face="Bold">'+k+' :</font> '+escape(str(v)),8.7,'Body',white,10.8,True)+1.5
 assert y<191,(who['id'],y)
 first=who['goals']['short'][0]['steps'][0]['label'];opening=first[0].lower()+first[1:]
 rect(36,203,540,30,PALE[0],7);txt(48,212,'PETITE VOIX',7.8,'Bold',COL[0])
 assert p(139,211,422,'« Et si je commençais par '+opening.rstrip('.?!')+'\u00a0?\u00a0»',9,'Italic',INK,10.6)<=21.2
 y=243
 for j,g in enumerate(who['goals']['short']): y+=card(36,y,540,g,j+1,0)+6
 assert y<=749,(who['id'],y)
 foot(n,phase_link=(who['id']+'-projets','Voir les projets'));C.showPage()
 C.bookmarkPage(who['id']+'-projets')
 header(n+1,f'FICHE {i+1:02d}   /   PROJETS')
 rect(36,40,540,147,DARK,9);portrait(who,47,51,88,115)
 txt(91,172,'RENDU DU MODÈLE DU JEU',6.8,'Bold',LIGHT,'center')
 txt(149,54,who['name'],28,'Title',white)
 txt(150,91,'CE QUI DONNE DU SENS À SON PARCOURS',8,'Bold',TEAL)
 y=106
 for k,v in [('Besoin',prof['needs']),('Ce qui l’a marqué',prof['formativeExperience'])]:
  y+=p(150,y,400,'<font face="Bold">'+k+' :</font> '+escape(str(v)),9.6,'Body',white,12.4,True)+4
 assert y<182,(who['id'],y)
 y=198
 for j,g in enumerate(who['goals']['medium']): y+=card(36,y,540,g,j+1,1)+8
 y+=card(36,y,540,who['goals']['long'][0],1,2)+12
 service=who.get('civic')
 if service:
  chunks=[('Contribution',service['label']),('À qui ça profite',service['recipient']),('Preuve à obtenir',service['proof'])]
 else:
  chunks=[('Progression','Le cap à long terme relie les acquis du personnage à un besoin du quartier.')]
 lines=[('<font face="Bold">'+k+' :</font> '+escape(v)) for k,v in chunks]
 hh=31+sum(measure(511,z,8.85,'Body',10.7,True)+1 for z in lines)
 assert y+hh<=749,(who['id'],y,hh)
 rect(36,y,540,hh,PALE[2],7)
 txt(49,y+8,'SON RÔLE DANS LA VILLE' if service else 'PROGRESSION',7.8,'Bold',COL[2])
 if service: txt(563,y+8,'EXEMPLE À OBSERVER',7.6,'Bold',COL[2],'right')
 at=y+22
 for z in lines: at+=p(49,at,511,z,8.85,'Body',INK,10.7,True)+1
 foot(n+1,phase_link=(who['id']+'-profil','Voir son profil'));C.showPage()
 C.bookmarkPage(who['id']+'-profil')
 header(n+2,f'FICHE {i+1:02d}   /   IDENTITÉ ET RELATIONS')
 rect(36,40,540,116,DARK,9);portrait(who,48,49,70,95)
 txt(134,55,who['name'],30,'Title',white)
 txt(135,96,'LE RÊVE QUI LUI DONNE UNE DIRECTION',8,'Bold',TEAL)
 p(135,113,425,prof['desire'],11.7,'Bold',white,15)
 lore=who['lore']; mind=who['mind']; details=lore['personal']
 def facts_column(x,y,w,title,items):
  txt(x,y,title,8.5,'Bold',COL[0]); y+=16
  for label,value in items:
   verified_entries.add((label,value))
   y+=p(x,y,w,'<font face="Bold">'+escape(label)+' :</font> '+escape(value),8.8,'Body',INK,11.65,True)+4
  return y
 common=lambda a,b: str(a)+' ; '+str(b)
 left=facts_column(36,170,255,'SES HABITUDES ET SES REPÈRES',[
  ('Quotidien', ' ; '.join(routines['tasks'])),
  ('Temps libre',routines['hobby']+' · '+DATA['places'][routines['leisure']]['name']),
  ('Mode de déplacement',details['transport']),
  ('Un souvenir',lore['memory']),
  ('Ce qu’il défend',lore['belief']),
  ('Ce qui peut le faire hésiter',lore['tension']),('Crainte de référence',FEARS[who['id']])])
 right=facts_column(320,170,256,'SA FAÇON DE PENSER ET DE PARLER',[
  ('Voix',mind['language']+' '+who['pace']['sentences']+'.'),
  ('Raisonnement',mind['reasoning']),
  ('Compétences',mind['competence']['expertise']),
  ('Limites',mind['competence']['limits']),
  ('En désaccord',mind['emotion']['disagreement']),
  ('Ce qui lui fait plaisir',mind['emotion']['delight'])])
 y=max(left,right)+8
 ln(36,y,576,y);y+=9
 txt(36,y,'RELATIONS DE DÉPART  /  PAS LES JAUGES DE TA PARTIE',8.5,'Bold',COL[1]);y+=16
 for person in prof['socialCircle']:
  y+=p(36,y,540,'<font face="Bold">'+escape(person['name'])+' :</font> '+escape(' '.join(person['sharedHistory'])),8.8,'Body',INK,11.85,True)+3
 if not prof['socialCircle']:
  y+=p(36,y,540,'Aucun lien de départ confirmé dans le registre. Les rencontres peuvent en créer.',8.8,'Body',MID,12)+4
 y+=6
 ln(36,y,576,y);y+=7
 path=who['path']
 y=facts_column(36,y,540,'LE PONT ENTRE SON PROJET ET LA VILLE',[
  ('Préparer par le moyen terme',who['goals']['medium'][int(path['track']=='medium-a')]['title']),
  ('Livrable visé',path['output']),
  ('Pour reconnaître un vrai résultat',service['proof'])])
 assert y<752,(who['id'],y)
 foot(n+2,phase_link=(who['id']+'-ville','Vie en ville'));C.showPage()
 C.bookmarkPage(who['id']+'-ville')
 header(n+3,f'FICHE {i+1:02d}   /   QUARTIER ET LIMITES')
 rect(36,40,540,98,DARK,9);portrait(who,48,48,58,76)
 txt(123,52,who['name'],26,'Title',white)
 txt(124,89,'OÙ LE CROISER ET CE QU’IL PEUT APPORTER',8,'Bold',TEAL)
 p(124,104,436,who['role'],10.2,'Bold',white,12)
 def dir_place(k):return 'À domicile' if k=='home' else DATA['places'].get(k,{}).get('name','Lieu à confirmer')
 def moment(m):return f'{m//60:02d} h {m%60:02d}'
 rr=lambda label,rows: (label,' ; '.join(x['label']+' ('+dir_place(x['place'])+')' for x in rows))
 y=facts_column(36,154,540,'ROUTINE DE BASE  /  À CONFIRMER DANS LA PARTIE',[
  ('Quart type',moment(routines['shift'])+' · '+dir_place(routines['work'])),
  ('Repères pour manger',dir_place(routines['breakfast'])+' (matin), '+dir_place(routines['meal'])+' (repas)'),
  rr('Courses et déplacements',routines['errands']),rr('Loisirs possibles',routines['leisureActivities']),
  ('Cadre de vie raconté',details['home']),('Objet ou détail raconté',details['feature']),('Souvenir fondateur',details['experience'])])
 y+=8;ln(36,y,576,y);y+=10
 y=facts_column(36,y,540,'CE QU’ON RECONNAÎT DANS SES ÉCHANGES',[
  ('Émotion de fond',mind['emotion']['baseline']),('Terrain familier',mind['competence']['familiarity']),
  ('Frictions de départ',lore['bond']),('Ce qu’il aime porter',BASE[who['id']]['taste']['clothes']),('Couleur préférée',BASE[who['id']]['taste']['color']),('Réaction possible à ta tenue',lore['arrivalReaction']['firstLook']),
  ('Si tu dis venir d’une autre époque',lore['arrivalReaction']['firstClaim'])])
 y+=8;ln(36,y,576,y);y+=10
 y=facts_column(36,y,540,'LIMITES POUR GOD ET LES ANGELS',[
  ('Savoir de départ',lore['knowledgeBoundary']),('Relations',prof['knowledgeBoundary']),
  ('Archive historique','Bible de 578 pages, dossier à partir de la p. '+str(history[who['id']])+('. Ancien métier de fabricant de vélos : remplacé dans le canon, non applicable.' if who['id']=='kian' else '. Les chiffres et adresses historiques ne décrivent pas ta partie.')),
  ('Preuve requise',service['proof']),
  ('Crainte et personnalité','La crainte sert à écrire une réaction plausible. Elle ne prouve ni l’humeur actuelle ni un événement passé.'),
  ('En partie','Un horaire n’est pas une position, un objet décrit n’est pas en inventaire et un lien de départ n’est pas un échange joué. Confirmer dans les registres du jeu.')])
 assert y<752,(who['id'],y)
 foot(n+3,phase_link=(who['id']+'-biens','Foyer et biens'));C.showPage()
 data=BASE[who['id']];home=data['home'];apt=home['apartment'];addr=data['fullAddress'];work=data['workAddress'];cont=home['containers']
 val=lambda x: 'Non renseigné' if x is None else str(x)
 join=lambda rows: ', '.join(rows) if rows else 'Aucun au départ'
 def subpage(suffix,num,category,title,blurb,next_page):
  C.bookmarkPage(who['id']+suffix);header(num,category)
  rect(36,42,540,100,DARK,9);portrait(who,46,50,60,83)
  txt(122,59,who['name'],25,'Title',white);txt(123,94,title,10,'Bold',TEAL)
  p(123,112,430,blurb,7.7,'Body',white,10)
  return lambda: (foot(num,phase_link=next_page),C.showPage())
 end=subpage('-biens',n+4,f'FICHE {i+1:02d}   /   FOYER ET ARGENT','BIENS, LOGEMENT ET ACTIVITÉ', 'Photographie d’une nouvelle partie vide à 13 h. Une adresse n’est pas une invitation.',(who['id']+'-competences','Compétences'))
 left=facts_column(36,160,254,'LOGEMENT ET LIEU DE TRAVAIL',[
  ('Logement',apt['label']),('Immeuble',val(addr.get('building'))),('Adresse du foyer',val(addr.get('address'))),
  ('Étage',val(apt['floor'])),('Porte',val(addr.get('door'))),('Format',apt['sizeLabel']),
  ('Lieu principal de travail',val(work.get('venue'))),('Adresse de travail',val(work.get('address'))),
  ('Activités de base',' ; '.join(routines['tasks'])),
  ('Responsabilités au registre',join([dir_place(x['id'])+' ('+{'cooperative':'collectif','commerce':'commerce','service':'service','public':'public'}.get(x['kind'], 'mandat')+')' for x in data['services'] or []])),
  ('Horaire','Voir le calendrier complet de 30 jours : des quarts et parcours distincts sont possibles.')])
 right=facts_column(321,160,255,'ARGENT ET BESOINS INITIAUX',[
  ('Solde',str(data['credits'])+' cr.'),('Encaissements',str(data['paid'])+' cr.'),('Dépenses',str(data['spent'])+' cr.'),
  ('Faim',str(data['needs']['faim'])+' / 100'),('Énergie',str(data['needs']['energie'])+' / 100'),
  ('Toilettes',str(data['needs']['toilettes'])+' / 100'),('Social',str(data['needs']['social'])+' / 100'),
  ('Objectif d’équipement',val(home['goal'].get('name')) if home['goal'] and home['goal'].get('name') else 'Aucune priorité d’achat au registre de départ'),
  ('Projet immobilier','Aucune offre ou mutation engagée au départ' if not home['propertyGoal'] else 'Une possibilité immobilière reste à confirmer dans le jeu'),
  ('Réserve visée',str(home['goal']['reserve'])+' cr.' if home['goal'] and 'reserve' in home['goal'] else 'Non définie'),
  ('Prix de la priorité',str(home['goal']['price'])+' cr.' if home['goal'] and 'price' in home['goal'] else 'Non défini')])
 y=max(left,right)+7
 ln(36,y,576,y);y+=10
 y=facts_column(36,y,540,'INVENTAIRE DU FOYER ET SUR SOI  /  QUANTITÉS DU MOTEUR',[
  ('Frigo',str(home['fridge']['used'])+' portion(s) sur '+str(home['fridge']['capacity'])),
  ('Rangement',str(home['storage']['used'])+' place(s) utilisée(s) sur '+str(home['storage']['capacity'])),
  ('Matériaux rangés',str(home['storage']['materials'])),('Objets du placard',join(cont['cabinet']['objects'])),
  ('Objets de la penderie',join(cont['wardrobe']['objects'])),('Objets disposés chez soi',join(cont['shelf']['objects'])),
  ('Registre des objets possédés',join([o['name']+' ('+str(o['bulk'])+' place'+('s' if o['bulk']!=1 else '')+')' for o in home['objects']])),
  ('Nourriture sur soi',str(home['cargo']['food'])),('Matériaux sur soi',str(home['cargo']['material'])),
  ('Objets sur soi',join([o['name'] for o in home['cargo']['objects']])),
  ('Objets convoités',join(data['taste']['wants'])),
  ('Goûts et objets',data['taste']['objects']),
  ('Numéro fictif',data['phone']+' · Le partage de son contact reste une décision distincte.'),
  ('Limite de précision','Si le moteur ne connaît que des portions, le PDF ne leur invente pas un nom, un prix ou un propriétaire différent.')])
 assert y<748,(who['id'],y)
 end()
 end=subpage('-competences',n+5,f'FICHE {i+1:02d}   /   APTITUDES','COMPÉTENCES ET CELLE À TRAVAILLER', 'Le niveau initial est un point de départ. Il ne donne pas de cours, de reçu ni de diplôme.', (who['id']+'-cal-0','Ouvrir le mois'))
 yy=160
 for skill in data['skills']:
  step=30 if who['id']=='zara' else 34
  rect(36,yy-1,540,step-2,white,4)
  txt(46,yy+2,skill['label'],9.1,'Bold')
  txt(565,yy+2,skill['rank']+' · '+str(skill['xp'])+' XP',8.5,'Bold',COL[1],'right')
  nxt=skill['next']
  p(46,yy+15,510,(nxt['name']+' : '+str(nxt['remaining'])+' XP à acquérir · '+nxt['test']) if nxt else 'Niveau maximal du registre.',8.4,'Body',MID,10)
  yy+=step
 y=yy+4
 y=facts_column(36,y,540,'TRADUIRE SON OBJECTIF EN TRAVAIL RÉEL',[
  ('Préparation',path['output']),('Utilité locale',service['label']),('Bénéficiaires',service['recipient']),
  ('Vérification attendue',service['proof'])]+
  ([('Atelier beauté prévu','Coiffure, barbe ou maquillage de scène. Comparer deux looks sous une lampe et demander l’accord du modèle. Cours pas encore jouable.')] if who['id']=='zara' else []))
 assert y<748,(who['id'],y)
 end()
 count=sum(len(x) for x in data['days'])+len(data['skills'])+sum(1+len(g['steps']) for group in who['goals'].values() for g in group)+len(verified_entries)+len(home['objects'])+len(prof['socialCircle'])
 assert count>150,(who['id'],count)
 DATA.setdefault('coverage',{})[who['id']]=count
 DATA.setdefault('initial',{})[who['id']]=data
 for block_id in range(8):
  ds=data['days'][block_id*4:block_id*4+4]
  start_day=1+block_id*4
  end=subpage('-cal-'+str(block_id),n+6+block_id,f'FICHE {i+1:02d}   /   AGENDA','MOIS DE RÉFÉRENCE · JOURS '+str(start_day)+' À '+str(start_day+len(ds)-1),
   'Horaires de base, avant imprévus et interactions. Fiche : '+str(count)+' entrées contrôlées.',
   (who['id']+'-cal-'+str(block_id+1),'Suite du mois') if block_id<7 else (who['id'],'Voir le quotidien'))
  heights=[155,155]
  max_rows=max(sum(len(d) for d in ds[i:i+2]) for i in (0,2))
  fs,leading,space=(7.65,8.9,2.3) if max_rows>26 else (8.05,9.6,2.5)
  for index,rows in enumerate(ds):
   k=index//2; x=36+280*k; yt=heights[k]
   txt(x,yt,'JOUR '+str(start_day+index),9,'Bold',COL[0]);yt+=17
   for row in rows:
    txt(x,yt,moment(row['from']).replace(' h ',':')+'–'+moment(row['end']).replace(' h ',':'),7.2,'Bold',COL[1])
    yt+=p(x+53,yt,201,row['label']+((' · '+row['place']) if row['place'] else ''),fs,'Body',INK,leading)+space
   heights[k]=yt+10
  assert max(heights)<748,(who['id'],heights)
  end()
# Annex: directions for extending occupations rather than adding decorative titles.
C.bookmarkPage('economy');C.addOutlineEntry('Annexe • métiers et équilibre d’Aurora','economy',0)
header(N,'ANNEXE   /   ÉCONOMIE CIRCULAIRE')
heading(36,58,'MÉTIERS D’AURORA','Pas juste un beau titre','Chaque rôle doit avoir une tâche observable et quelqu’un qui en bénéficie. Les intitulés ci-dessous sont des pistes, pas des nouveaux habitants ni des capacités annoncées.')
block(36,173,260,'EXEMPLE   /   EAU','Mainteneuse de boucle d’eau','Elle relève le débit, repère une fuite puis vérifie le circuit après réparation. Les jardins et logements en bénéficient. À construire : mesures persistantes et effet réel sur les réserves.')
block(316,173,260,'EXEMPLE   /   MATIÈRES','Artisan du réemploi','Une charnière usée passe de la collecte au tri, puis à la réparation. La pièce testée revient à l’inventaire. Si elle échoue, elle retourne au stock de matières, pas à la vente.')
block(36,313,260,'CONDITION   /   ORBITE','Un rôle relié à la ville','Un métier orbital n’a de sens que si le jeu lui donne des données, de la logistique ou un lien narratif utile. Aucun astronaute n’est ajouté sur la seule force du titre.')
block(316,313,260,'TEST   /   VIE DU QUARTIER','Qui dépend de qui ?','Si un habitant s’absente, montrer le service ralenti, la personne affectée et une solution de relève. Le lendemain, distinguer l’effet constaté de ce qui reste à réparer.')
rect(36,461,540,132,D2,9)
txt(49,476,'LA BOUCLE À RENDRE JOUABLE',10,'Bold',TEAL)
p(49,499,512,'Récupérer → trier → réparer ou recycler → tester → réutiliser. Une pièce n’est déclarée utile que lorsqu’elle revient réellement dans un service, un inventaire ou un poste accessible. Une action n’invente jamais des ressources.',10.5,'Body',white,14)
p(49,551,512,'Les exemples des fiches décrivent ce qu’on doit pouvoir observer. Ils ne sont pas des actions déjà accomplies dans une partie.',9.15,'Body',LIGHT,12)
foot(N);C.showPage()
C.save()
print(O,N,len(P),len(G),A, sum(len(q['goals']['short'])==4 for q in P))
with open(os.environ.get('NEON_PDF_DATA','/tmp/neon_bible_pdf_data.json'),'w') as fd: json.dump(DATA,fd,ensure_ascii=False)

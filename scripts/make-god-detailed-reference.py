from pathlib import Path
from html import escape
import json,os,subprocess,textwrap
from collections import defaultdict
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from xml.sax.saxutils import quoteattr
p=Path(__file__).resolve().parent.parent
raw=subprocess.check_output(['node','--input-type=module','-e',"import {GOD_CASE_INDEX} from './public/god-references.js'; console.log(JSON.stringify(GOD_CASE_INDEX));"],cwd=p)
cases=json.loads(raw)
groups=defaultdict(list)
for x in cases:groups[x['group']].append(x)
assert len(cases)==118 and len({x['id'] for x in cases})==118
out=Path(os.environ.get('NEON_GOD_DETAIL_PDF','/workspace/shared/Neon-Horizon-God-Dossier-detaille.pdf'))
sources=json.loads((p/'docs/references-god/sources-detaillees.json').read_text())
for n,f in [('body','DejaVuSans'),('bold','DejaVuSans-Bold')]:pdfmetrics.registerFont(TTFont(n,f'/usr/share/fonts/truetype/dejavu/{f}.ttf'))
c=canvas.Canvas(str(out),pagesize=letter);c.setTitle('Néon Horizon · Dossier détaillé de God')
W,H=letter; paper='#F6F9F7'; ink='#142731'; green='#116951'; muted='#4B6367';line='#D4E0DE'
N=4+sum((len(rows)+3)//4 for rows in groups.values())
def rect(x,y,w,h,col):
 c.setFillColor(HexColor(col));c.rect(x,H-y-h,w,h,stroke=0,fill=1)
def text(x,y,s,sz=10,font='body',col=ink):
 c.setFont(font,sz);c.setFillColor(HexColor(col));c.drawString(x,H-y-sz,s)
def para(x,y,s,w=520,sz=9.6,leading=13,color=ink,markup=False):
 p=Paragraph(s if markup else escape(s),ParagraphStyle('p',fontName='body',fontSize=sz,leading=leading,textColor=HexColor(color)))
 _,h=p.wrap(w,790);p.drawOn(c,x,H-y-h);return h
def head(n,title,k='DOSSIER DÉTAILLÉ'):
 rect(0,0,W,H,paper);rect(0,0,W,111,ink);rect(43,25,34,3,'#70DCC2')
 text(43,41,'NÉON HORIZON  /  FIRMAMENT  /  '+k,8.5,'bold','#86D9C1')
 text(43,65,title,23,'bold','#FFFFFF')
 rect(43,744,526,1,line);text(43,757,'1 DÉCEMBRE 2026    •    RÉCEPTION LOCALE    •    CONSULTER PAR SUJET',8,'bold',muted)
 text(534,757,f'{n:02d} / {N:02d}',8,'bold',muted)
def bookmark(tag,label):
 c.bookmarkPage(tag);c.addOutlineEntry(label,tag,0)
def link(tag,x,y,w,h):
 c.linkRect('',tag,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def block(y,title,txt):
 text(43,y,title,12,'bold',green);y+=20
 y+=para(43,y,txt);rect(43,y+9,526,1,line)
 return y+24
head(1,'Dossier détaillé de God','SOMMAIRE')
bookmark('sommaire','Sommaire')
y=130
y+=para(43,y,'Un guide de quatre pages sert à retrouver les règles vite. Ce dossier rassemble le détail des 118 scénarios : constat, limite et prochaine vérification. Les volumes longs restent consultables à la fin de l’index documentaire, sans que leurs anciennes dates fassent foi.',sz=10.7,leading=15)+17
for tag,title,ext in [('regles','Règles détaillées et preuves','Actes, mémoire, agenda, états de partie'),('metiers','Habitants, lieux et capacités','Jauges, qualifications, cas limites, droits'),('sources','Cahiers complets par sujet','Le détail de conception, à lire avec les corrections actuelles')]:
 text(43,y,title,12,'bold',green);text(43,y+16,ext,9,'body',muted);link(tag,43,y,520,30);y+=46
for i,(g,rows) in enumerate(groups.items()):
 text(43,y,g,12,'bold',green);text(43,y+17,f'{len(rows)} scénarios · {rows[0]["id"]} à {rows[-1]["id"]}',9,'body',muted)
 link('g'+str(i),43,y,520,32);y+=47
assert y<730
c.showPage()
head(2,'Règles détaillées et preuves')
bookmark('regles','Règles détaillées et preuves')
y=130
for title,txt in [
 ('Contexte utile, pas un déversement','Choisir l’habitant et le sujet : voix et tempérament en premier, puis métier, relations de départ, goûts, ambitions ou craintes si la question le demande. Un récit fictif n’est pas un souvenir de la joueuse. Ne pas importer des fiches d’autres habitants pour répondre à sa place.'),
 ('Quatre états à garder séparés','Canon : identité et dispositions de départ. Projet : idée, calendrier ou objet convoité. Fait de partie : action attestée, lieu et interlocuteur précis. Rapport d’essai : observation sur une copie, pas preuve sur la sauvegarde de Cindy.'),
 ('Conditions d’un constat','Préciser qui, où, quand, objet ou service, et état avant/après. Un film annoncé, une iframe chargée ou un rayon de lumière ne prouvent pas le film vu. Regarder si l’objet est atteignable, si le poste est effectivement présent et si l’action produit le résultat attendu.'),
 ('Permissions et limites','Un nom de contact, un lieu connu ou une description ne donnent pas d’accès. Respecter les refus, les consentements et la disponibilité des habitants. L’atelier peut essayer des recettes bornées sans exécution arbitraire ni publication.'),
 ('Calendrier adaptable','Tant que l’événement a cours et que son trajet est valide, il peut prendre la priorité. Une retenue en conversation ne consomme rien du stock, ne valide aucun travail et n’arrête pas les besoins. À la reprise, l’habitant repart de sa position réelle vers le plan encore valable.')]:
 y=block(y,title,txt)
assert y<736
c.showPage()
head(3,'Habitants, lieux et capacités')
bookmark('metiers','Habitants, lieux et capacités')
y=130
for title,txt in [
 ('Consulter un habitant','Chercher son nom dans Firmament et ouvrir sa fiche pour l’activité, les objectifs et les traces. Utiliser la Bible pour le canon initial : métier, foyer, caractère, liens, crédits et inventaire au départ; le téléphone et l’accès en partie restent régis par les actes réels.'),
 ('Identifier la capacité de départ','Une fonction, un métier, un intérêt ou un projet ne valent pas une qualification. Pour une aide, déterminer l’action, le poste, l’équipement, le bon acteur, le droit d’agir, les prérequis et le résultat observable. Un niveau hérité ne suffit pas à déclarer une réalisation.'),
 ('Ajouter le suivi d’une capacité','Une jauge peut être proposée puis confirmée à zéro pour une preuve existante. Sources du pilote : exercices validés d’accessibilité, d’archives ou de réparation; ordinateur, lampe, portion de cantine ou manteau terminés. Le bon acteur, la bonne source, une preuve nouvelle et une seule prise en compte sont nécessaires.'),
 ('Régler les conflits de priorité','Le calendrier ne force ni un lieu fermé ni un rendez-vous expiré. Une nécessité urgente peut suspendre une demande qui reste valide. Pendant une escorte acceptée, conserver la destination; après sa fin, vérifier la routine au moment présent.'),
 ('Quand il manque un outil','Enregistrer le manque plutôt que faire parler le personnage comme si l’objet ou l’atelier existait. Préparer et vérifier une recette locale si elle est reconnue. Garder la demande ouverte si le résultat n’a pas été rejoué dans la scène.')]:
 y=block(y,title,txt)
assert y<736
c.showPage()
head(4,'Les cahiers complets par sujet')
bookmark('sources','Cahiers complets par sujet')
y=126
for d in sources:
 url='https://chatgpt.com/library?file_id='+d['id']+'&account_id=personal'
 txt=d['title']+' · '+str(d['pages'])+' p.'
 text(43,y,txt,11,'bold',green)
 c.linkURL(url,(43,H-y-19,570,H-y+2),relative=0,thickness=0)
 y+=19+para(43,y+19,d['use'],sz=9.3,leading=12)+14
assert y<737
c.showPage()
n=5
for i,(g,rows) in enumerate(groups.items()):
 for start in range(0,len(rows),4):
  k=rows[start:start+4];head(n,g,'ESSAIS / '+k[0]['id']+'–'+k[-1]['id'])
  if start==0:bookmark('g'+str(i),g)
  text(43,124,'ESSAIS PARTIELS ET DOSSIERS OUVERTS  /  AUCUNE VALIDATION GLOBALE',8,'bold',green)
  y=145
  for case in k:
   c.bookmarkPage(case['id'])
   r=case['review']
   text(43,y,case['id']+'  ·  '+('OUVERT' if r['state']=='ouvert' else 'ESSAI PARTIEL'),8,'bold',green)
   y+=14+para(43,y+14,case['title'],sz=11.2,leading=14)+6
   y+=para(43,y,'<b>Constat :</b> '+escape(r['proof']),sz=9.3,leading=12,markup=True)+4
   y+=para(43,y,'<b>À vérifier :</b> '+escape(r['left']),sz=9.3,leading=12,markup=True)+6
   text(43,y,f'Protocole de conception : Grand Cahier, p. {case["page"]}',8,'body',muted);y+=16
   rect(43,y,526,1,line);y+=12
  assert y<740,(n,y)
  link('sommaire',43,752,260,20)
  c.showPage();n+=1
assert n==N+1
c.save()
print(N,len(cases))

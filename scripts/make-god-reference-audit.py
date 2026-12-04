import json, os
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
src=Path(__file__).resolve().parent.parent
d=json.loads((src/'docs/references-god/actualisation-v281.json').read_text())
O=os.environ.get('NEON_AUDIT_OUT','/workspace/shared/Neon-Horizon-mise-a-jour-des-PDF-de-God.pdf')
for name,font in [('N','DejaVuSans'),('B','DejaVuSans-Bold')]:pdfmetrics.registerFont(TTFont(name,f'/usr/share/fonts/truetype/dejavu/{font}.ttf'))
C=canvas.Canvas(O,pagesize=letter,pageCompression=1);C.setTitle('Néon Horizon | Registre actualisé des PDF de God')
W,H=letter
dark='#102939'; gray='#385261'; accent='#087866'
def draw(x,y,s,size=10,font='N',color=dark):
 C.setFillColor(colors.HexColor(color));C.setFont(font,size);C.drawString(x,H-y-size,s)
def paragraph(x,y,s,w=516,size=10,leading=14,color=gray):
 a=Paragraph(s,ParagraphStyle('p',fontName='N',fontSize=size,leading=leading,textColor=colors.HexColor(color)))
 _,h=a.wrap(w,850);a.drawOn(C,x,H-y-h);return y+h+4
for page,theme in enumerate(['God et les outils','Habitants et monde','Archives et continuité'],1):
 C.setFillColor(colors.HexColor('#F3F7F7'));C.rect(0,0,W,H,fill=1,stroke=0)
 C.bookmarkPage('p'+str(page));C.addOutlineEntry(theme,'p'+str(page),0)
 draw(38,28,'AURORA 2089   /   FIRMAMENT  /   RÉFÉRENCE 02',8,'B',accent)
 draw(38,49,theme,27,'B')
 draw(38,90,'ÉTAT DE RÉFÉRENCE : V281   ·   1 DÉCEMBRE 2026',8,'B',accent)
 y=109
 if page==1:y=paragraph(38,y,'Neuf PDF du registre rapprochés de leurs sources (1 268 pages). Le présent rectificatif accompagne les cahiers originaux, pas une réécriture qui efface leur historique. Pour les profils en jeu, utiliser la nouvelle Bible des 50 habitants.',size=10)
 for i in ((0,1,5),(6,4,2),(3,7,8))[page-1]:
  r=d[i]
  draw(38,y+9,r['title']+f" · {r['pages']} p.",12,'B')
  draw(38,y+28,r['status'].upper(),7.8,'B',accent)
  y=paragraph(38,y+44,'<b>Où lire :</b> '+escape(r['repere']),size=9.1,leading=11.8)
  y=paragraph(38,y,'<b>Ce qu’on a pu vérifier :</b> '+escape(r['proof']),size=9.4,leading=12.65)
  y=paragraph(38,y,'<b>Ce qui reste :</b> '+escape(r['left']),size=9.4,leading=12.65)
  y+=10
  C.setStrokeColor(colors.HexColor('#CBD9D9'));C.line(38,H-y,574,H-y)
  y+=6
 assert y<742,(page,y)
 draw(38,759,'ARCHIVES CONSERVÉES   /   LA PREUVE EN JEU FAIT FOI',8,'B',gray)
 draw(550,758,str(page)+' / 3',9,'B')
 C.showPage()
C.save()

import json, sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from PIL import Image
src, out = Path(sys.argv[1]), Path(sys.argv[2])
info=json.loads((src/'profile.json').read_text())
for name,file in [('Sans','DejaVuSans.ttf'),('Strong','DejaVuSans-Bold.ttf'),('Title','DejaVuSerif-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/dejavu/'+file))
W,H=920,652
c=canvas.Canvas(str(out),pagesize=(W,H))
all_residents=len(info)==50
total=102 if all_residents else 5
c.setTitle('Néon Horizon | 50 personnages : portraits, tenues et matières' if all_residents else 'Néon Horizon | Zara et Yuna : portraits, tenues et matières')
bg='#101a26'; panel='#182838'; muted='#adc4d3'; ink='#f2edf2'; mint='#8be6c3'; rule='#345163'
def rect(x,y,w,h,color,rad=0):
    c.setFillColor(HexColor(color))
    if rad: c.roundRect(x,H-y-h,w,h,rad,stroke=0,fill=1)
    else: c.rect(x,H-y-h,w,h,stroke=0,fill=1)
def txt(text,x,y,size=14,col=ink,font='Sans'):
    c.setFont(font,size);c.setFillColor(HexColor(col));c.drawString(x,H-y,text)
def wrap(text,x,y,w,size=14,col=ink,font='Sans',leading=21):
    for row in simpleSplit(text,font,size,w):
        txt(row,x,y,size,col,font);y+=leading
    return y
def img(name,x,y,w,h,bgcover='#1e2730'):
    p=src/(name+'.png');a,b=Image.open(p).size
    rect(x,y,w,h,bgcover)
    f=min(w/a,h/b);rw,rh=a*f,b*f
    c.drawImage(ImageReader(str(p)),x+(w-rw)/2,H-y-(h-rh)/2-rh,rw,rh,mask='auto')
def page(k,title,sub):
    rect(0,0,W,H,bg)
    txt('NÉON HORIZON  /  CARNET VISUEL',34,34,13,mint,'Strong')
    txt(title,34,76,31,ink,'Title')
    txt(sub,35,103,13,muted)
    rect(34,608,852,1,rule)
    txt('Aurora • Rendus de la copie locale' if all_residents else 'Aurora • Rendus de la copie locale, avant les retouches proposées',35,632,10,muted)
    txt(f'{k:02d}  /  {total:02d}',835,632,10,muted,'Strong')
if all_residents:
    page(1,'Les 50 personnages','Sommaire cliquable • Portraits, silhouettes et vêtements séparés')
    c.bookmarkPage('sommaire')
    c.addOutlineEntry('Sommaire','sommaire')
    for i,(id,p) in enumerate(info.items()):
        col,j=divmod(i,17)
        x,y=34+col*288,137+j*24
        rect(x,y-16,272,21,panel,4)
        txt(f'{i*2+2:02d}',x+11,y,11,mint,'Strong')
        txt(p['name'],x+49,y,13)
        c.linkRect('',id,(x,H-y-5,x+272,H-y+16),relative=0,thickness=0)
    txt('Échantillons des cinq matières',612,575,13,mint,'Strong')
    c.linkRect('','matieres',(609,H-584,887,H-557),relative=0,thickness=0)
    c.showPage()
    for i,(id,p) in enumerate(info.items()):
        index=i*2+2
        c.bookmarkPage(id)
        c.addOutlineEntry(p['name'],id,0)
        height=f"  •  {p['heightCm']} cm" if p.get('heightCm') else ''
        page(index,p['name']+' | Portrait',p['role']+height)
        img(id+'-face',34,128,254,400);img(id+'-silhouette',299,128,224,400)
        txt('Visage de près',34,554,14,mint,'Strong');txt('Silhouette de loin',299,554,14,mint,'Strong')
        rect(543,128,343,441,panel,12)
        x,y=561,163
        for label,value in [('PERSONNALITÉ',p['personality'][:1].upper()+p['personality'][1:]),('MÉTIER',p['role']),('PASSION PRINCIPALE',p['passion'])]:
            txt(label,x,y,12,mint,'Strong')
            y=wrap(value,x,y+27,305,14,ink,leading=20)+28
        txt('Sommaire',744,632,10,mint,'Strong')
        c.linkRect('','sommaire',(742,H-641,810,H-621),relative=0,thickness=0)
        c.showPage()
        c.bookmarkPage(id+'-tenues')
        c.addOutlineEntry('Vêtements et matières',id+'-tenues',1)
        page(index+1,p['name']+' | Vêtements et matières','Vêtements séparés du corps pour voir la coupe et les finitions.')
        for suffix,x in [('tenue',34),('dos',282)]: img(id+'-'+suffix,x,132,238,404)
        txt('Tenue de face',34,562,14,mint,'Strong');txt('Tenue de dos',282,562,14,mint,'Strong')
        rect(538,131,348,448,panel,12)
        img(id+'-detail',553,146,318,180)
        txt('Détail du vêtement',554,350,13,mint,'Strong')
        txt('FINITION DE LA TENUE',554,388,11,mint,'Strong')
        yy=wrap(p.get('texture') or 'Tenue d’atelier Bergs02',554,415,302,14,ink,leading=21)
        txt('MATIÈRES SIMULÉES',554,yy+23,11,mint,'Strong')
        material={23:'coton',24:'velours',25:'métal',26:'tissu technique',31:'satin'}
        picks=sorted(p['surfaces'].items(),key=lambda kv:-kv[1])
        wrap(', '.join(material[int(k)] for k,v in picks).capitalize()+'.',554,yy+48,302,13,muted,leading=20)
        txt('Sommaire',744,632,10,mint,'Strong')
        c.linkRect('','sommaire',(742,H-641,810,H-621),relative=0,thickness=0)
        c.showPage()

labels={
 'zara':('Zara','Crée des vêtements dont la lumière suit les mouvements.','Réinventer la silhouette par la coupe et les façons de porter les vêtements.','Adoucir l’angle et l’épaisseur des sourcils sans changer leur couleur prune.',
         'Bleu pétrole, liserés rose et prune, finitions sombres','Velours simulé','L’esprit brocart est un détail visuel des liserés : il n’a pas de matière séparée dans le rendu actuel.'),
 'yuna':('Yuna','Crée des jardins où le vent fait vibrer de petits carillons.','Accorder de petites pierres sonores pour le plaisir.','Déplacer la mèche qui cache un œil, sans remplacer sa coiffure.',
         'Vert sauge, bleu-vert, accents crème','Coton gaufré simulé','La couleur crème est un accent du costume, pas une matière différente dans le rendu actuel.')}
for j,(id,row) in enumerate([] if all_residents else labels.items()):
    name,work,passion,fix,palette,mat,note=row;p=info[id]
    page(j*2+1,name+' | Portrait',p['role']+'  •  '+str(p['heightCm'])+' cm')
    img(id+'-face',34,128,254,400);img(id+'-silhouette',299,128,224,400)
    txt('Visage de près',34,554,14,mint,'Strong');txt('Silhouette de loin',299,554,14,mint,'Strong')
    rect(543,128,343,441,panel,12)
    x=561;y=163
    for label,value in [('PERSONNALITÉ',p['personality'].capitalize()+'.'),('MÉTIER',work),('PASSION',passion),('À RETOUCHER',fix)]:
        txt(label,x,y,12,mint,'Strong')
        y=wrap(value,x,y+27,305,14,ink,leading=20)+28
    c.showPage()
    page(j*2+2,name+' | Vêtements et matières','Vêtements seuls : le visage, les cheveux et les mains sont masqués.')
    img(id+'-tenue',34,132,238,404);img(id+'-dos',282,132,238,404)
    txt('Tenue de face',34,562,14,mint,'Strong');txt('Tenue de dos',282,562,14,mint,'Strong')
    rect(538,131,348,448,panel,12)
    img(id+'-detail',553,146,318,180)
    txt('Détail du vêtement',554,350,13,mint,'Strong')
    txt('MATIÈRE DANS LE JEU',554,388,11,mint,'Strong')
    txt(mat,554,413,16,ink,'Strong')
    yy=wrap(palette,554,441,308,13,ink,leading=19)
    wrap(note,554,yy+17,304,12,muted,leading=18)
    c.showPage()
c.bookmarkPage('matieres')
if all_residents: c.addOutlineEntry('Les cinq matières', 'matieres',0)
page(total,'Les cinq matières vestimentaires','Échantillons calculés avec les motifs du moteur : ils ne sont pas des photos de tissus.')
samples=[
 ('cotton','Coton','Un grain régulier et plutôt mat. Utilisé dans la tenue de Yuna.'),
 ('velvet','Velours','Un grain doux et un rendu plus profond selon la lumière. Utilisé dans la tenue de Zara.'),
 ('metal','Métal','Un motif plus marqué et des reflets. Non utilisé par les deux tenues montrées ici.'),
 ('technical','Tissu technique','Une trame serrée qui évoque les vêtements fonctionnels. Non utilisé ici.'),
 ('satin','Satin','Une surface fine au reflet doux. Non utilisé ici.')]
for i,(file,name,description) in enumerate(samples):
    y=128+i*90
    rect(34,y,852,78,panel,9)
    img('mat-'+file,46,y+7,251,64)
    txt(name,318,y+29,17,ink,'Strong')
    if all_residents: description=description.split(' Utilisé')[0].split(' Non utilisé')[0]
    wrap(description,318,y+52,540,12,muted,leading=16)
c.showPage()
c.save()


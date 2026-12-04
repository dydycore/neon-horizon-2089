"""Bind an indexed PDF to the 50 real local resident meshes (two camera views)."""
from io import BytesIO
from pathlib import Path
import json
import sys
from PIL import Image, ImageChops
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

root, out = map(Path, sys.argv[1:])
profiles = list(json.loads((root/'profile.json').read_text()).items())
assert len(profiles) == 50 and len({d['name'] for _, d in profiles}) == 50
for name, file in [('N','DejaVuSans.ttf'), ('B','DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, '/usr/share/fonts/truetype/dejavu/'+file))
W,H = 860,652
pages = 1 + (len(profiles)+3)//4
c = canvas.Canvas(str(out), pagesize=(W,H))
c.setTitle('Néon Horizon | Les 50 visages')
def rect(x,y,w,h,color):
    c.setFillColor(HexColor(color))
    c.rect(x,y,w,h,fill=1,stroke=0)
def txt(value,x,y,size=11,color='#eef4fb',font='N'):
    c.setFillColor(HexColor(color)); c.setFont(font,size); c.drawString(x,y,value)
def link(dest,x,y,w,h):
    c.linkRect('',dest,(x,y,x+w,y+h),relative=0,thickness=0)
def begin(page):
    rect(0,0,W,H,'#101a26')
    txt('NÉON HORIZON   /   GALERIE DES HABITANTS',32,622,12,'#91e9ca','B')
    txt('Les 50 visages',32,582,32,font='B')
    txt('De face et de trois quarts · Modèles de la copie locale',33,556,12,'#b4c8d8')
    txt(f'{page:02d} / {pages:02d}',785,22,10,'#91e9ca')
    if page>1:
        txt('Retour au sommaire',32,22,10,'#91e9ca','B')
        link('sommaire',28,15,125,19)
begin(1)
c.bookmarkPage('sommaire'); c.addOutlineEntry('Sommaire','sommaire')
for i,(id,d) in enumerate(profiles):
    col,row=divmod(i,17); x,y=32+col*269,513-row*26
    rect(x,y-8,252,23,'#182a38')
    txt(str(i+1).zfill(2),x+11,y,10,'#91e9ca','B')
    txt(d['name'],x+45,y,13)
    link(id,x,y-8,252,23)
c.showPage()

def draw_image(p,x,y):
    im=Image.open(p).convert('RGB')
    assert im.size==(440,510),p
    b=ImageChops.difference(im,Image.new('RGB',im.size,im.getpixel((0,0)))).getbbox()
    assert b and b[1]>3 and b[2]-b[0]>95,p
    # Keep the neck and shoulder line, but leave out unused bottom space.
    im=im.crop((24,35,416,467))
    by=BytesIO();im.save(by,format='JPEG',quality=94,subsampling=0);by.seek(0)
    c.drawImage(ImageReader(by),x,y,162,178)

for i,(id,d) in enumerate(profiles):
    grid=i%4
    if grid==0:begin(2+i//4)
    x,y=32+(grid%2)*404,530-(grid//2)*244
    c.bookmarkHorizontalAbsolute(id,y+4)
    c.addOutlineEntry(d['name'],id)
    rect(x,y-232,391,235,'#182a38')
    title=d['name']
    if id=='nils':title+=' · casque revisité'
    txt(title,x+13,y-19,15,font='B')
    draw_image(root/(id+'-face.png'),x+13,y-205)
    draw_image(root/(id+'-troisquarts.png'),x+204,y-205)
    txt('De face',x+13,y-222,10,'#91e9ca','B')
    txt('De trois quarts',x+204,y-222,10,'#91e9ca','B')
    if grid==3 or i==len(profiles)-1:c.showPage()
c.save()

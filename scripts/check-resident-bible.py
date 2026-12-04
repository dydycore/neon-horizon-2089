import json,os,re,unicodedata
from pathlib import Path
import fitz
from PIL import Image
folder=Path(os.environ.get('NEON_PDF_QA','/workspace/shared/neon-bible-qa'));folder.mkdir(exist_ok=True)
base=Path('/workspace/shared')
d=fitz.open(os.environ.get('NEON_PDF_OUT',base/'Neon-Horizon-bible-integrale-des-50-habitants-God.pdf'))
a=fitz.open(os.environ.get('NEON_AUDIT_OUT',base/'Neon-Horizon-mise-a-jour-des-PDF-de-God.pdf'))
source=json.load(open(os.environ.get('NEON_PDF_DATA','/tmp/neon_bible_pdf_data.json')))
P={p['name']:p for p in source['people']}
FEARS=json.load(open(Path(__file__).resolve().parent.parent/'docs/references-god/craintes-de-reference.json'))
def norm(t):return ' '.join(unicodedata.normalize('NFC',t).split())
def safe(page):
 t=page.get_text()
 assert '�' not in t
 for b in page.get_text('blocks'):assert b[0]>=29 and b[2]<=585 and b[1]>15 and b[3]<787,(page.number,b)
 return norm(t)
assert len(d)==706 and len(a)==3
assert set(int(link['page']) for k in (1,2) for link in d[k].get_links()[:25])==set(range(6,706,14))
goals=steps=rels=days=slots=0
assert len(P)==50 and len(source['initial'])==50 and len(source['coverage'])==50
for i,(_,name,j) in enumerate(d.get_toc()[5:55]):
 assert j==6+i*14
 who=P[name]; kid=who['id']; initial=source['initial'][kid]
 daily,project,profile,city,house,skills,*calendar=[d[k] for k in range(j-1,j+13)]
 for pg in [daily,project,profile,city,house,skills,*calendar]:
  assert name in safe(pg) and len(pg.get_images())==1
  assert len(pg.get_links())==3
 for group,pg in [('short',daily),('medium',project),('long',project)]:
  t=safe(pg)
  for g in who['goals'][group]:
   assert norm(g['title']) in t
   goals+=1
   for s in g['steps']:
    assert norm(s['label']) in t
    steps+=1
 t=safe(profile)
 assert norm(who['profile']['desire']) in t and norm(who['path']['output']) in t and norm(FEARS[kid]) in t
 for row in who['profile']['socialCircle']:
  assert row['name'] in t and norm(' '.join(row['sharedHistory'])) in t
  rels+=1
 assert norm(who['lore']['personal']['home']) in safe(city)
 assert norm(initial['taste']['color']) in safe(city)
 h=safe(house)
 assert initial['phone'] in h and f"{initial['credits']} cr." in h
 for obj in initial['home']['objects']:assert norm(obj['name']) in h
 for want in initial['taste']['wants']:assert norm(want) in h
 for address in (initial['fullAddress'].get('address'),initial['workAddress'].get('address')):
  if address:assert norm(address) in h
 assert len(initial['days'])==30
 assert source['coverage'][kid]>150
 for day_idx,day in enumerate(initial['days']):
  t=safe(calendar[day_idx//4])
  assert re.search(r'\bJOUR '+str(day_idx+1)+r'\b',t)
  assert day[0]['from']==0 and day[-1]['end']==1440
  assert all(a['end']==b['from'] for a,b in zip(day,day[1:]))
  for row in day:
   assert norm(row['label']) in t,(kid,day_idx,row['label'])
  days+=1
  slots+=len(day)
assert (goals,steps,rels,days)==(310,669,100,1500)
for pg in a:
 t=safe(pg)
 assert t.count('Ce qu’on a pu vérifier')==3 and t.count('Ce qui reste')==3
for name,f,ids in [('bible',d,[0,1,5,7,9,10,11,19,380,381,382,383,705]),('audit',a,[0,1,2])]:
 for i in ids:f[i].get_pixmap(matrix=fitz.Matrix(1,1)).save(str(folder/f'{name}-{i+1:03d}.png'))
lo=min(source['coverage'].values());hi=max(source['coverage'].values())
print(f'{len(d)} pages, 50 fiches, {goals} buts, {steps} étapes, {rels} liens canoniques, {days} journées continues, {slots} créneaux, {lo} à {hi} entrées par fiche.')

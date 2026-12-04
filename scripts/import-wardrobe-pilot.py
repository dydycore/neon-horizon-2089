"""Adapt the previously verified private asset kit to lazy runtime modules."""
import base64, hashlib, json, re, sys, zipfile
from pathlib import Path
from gzip import decompress
from struct import unpack_from
root=Path(__file__).resolve().parents[1]
slots=['head','hair','top','hand','trousers','shoe']
with zipfile.ZipFile(sys.argv[1]) as z:
    receipts=json.loads(z.read('pilot-wardrobe.json'))
    market={}
    for name,b in receipts['models'].items():
        body=name.lower()
        assert re.fullmatch(r'[a-z]+\d{2}',body)
        sex=b['designSourceGender']
        model={'label':name,'gender':sex,'parts':{}}
        for slot in slots:
            data=b['components'][slot]
            pid=body+'-'+slot
            assert data['id']==pid and data['file']==pid+'.bin.gz'
            packed=z.read(data['file'])
            raw=decompress(packed)
            assert hashlib.sha256(raw).hexdigest()==data['runtimeSha256']
            assert raw[:4]==b'NHBR' and hashlib.sha256(raw[8:176]).hexdigest()==b['rigKey']
            assert unpack_from('<H',raw,6)[0]==data['triangles']*3
            (root/'public'/('wardrobe-'+pid+'-data.js')).write_text('export const meshGzip64='+json.dumps(base64.b64encode(packed).decode())+';\n')
            model['parts'][slot]={'id':pid,'triangles':data['triangles'],'bytes':len(packed)}
        market[body]=model
    pairs={k:[[r['top'],r['trousers']] for r in v] for k,v in receipts['compatibleCombos'].items()}
    (root/'public'/'wardrobe-pilot-catalog.js').write_text('export const PILOT_BODIES='+json.dumps(market,separators=(',',':'))+';\nexport const PILOT_PAIRS='+json.dumps(pairs,separators=(',',':'))+';\n')

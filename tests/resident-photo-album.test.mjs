import test from 'node:test';
import assert from 'node:assert/strict';
import {captureDiegoWorldPhoto,createResidentPhotoAlbum,diegoPhotoCamera,validateResidentPhotoAlbum,validDiegoJPEG} from '../public/resident-photo-album.js';
const photograph='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDACgcHiMeGSgjISMtKygwPGRBPDc3PHtYXUlkkYCZlo+AjIqgtObDoKrarYqMyP/L2u71////m8H////6/+b9//j/2wBDASstLTw1PHZBQXb4pYyl+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj/wAARCAC0AUADASIAAhEBAxEB/8QAGAABAQEBAQAAAAAAAAAAAAAAAAMCBAX/xAAbEAEAAQUBAAAAAAAAAAAAAAAAAQIREhNRYf/EABkBAQEBAQEBAAAAAAAAAAAAAAADAgEEBf/EABcRAQEBAQAAAAAAAAAAAAAAAAARARL/2gAMAwEAAhEDEQA/APKAdaAAAAAAAAbAZVAAAAAAAAbAZUAAAAAAAAbAcVAAAAAAAAcwCrwgAAAAAAANgMqgAAAAAAANgMqAAAAAAAANgOKgAAAAAAAOYb1z4a58UrwXGBvXPhrnwpcYG9c+GufClxgb1z4a58KXGBvXPhrnwpcBvXPhrnxmq3GBvXPhrnwpcYG9c+GufClxgb1z4a58KXGBvXPhrnwpcBvXPhrnxyq3GBvXPhrnwpcYG9c+GufClxgb1z4a58KXGBvXPhrnwpcBvXPhrnxmqXGBvXPhrnwpcYG9c+GufClxgb1z4a58KXGBvXPhrnwpcSAafOAAAAAAAAbAcUAAAAAAAAbAZVAAAAAAAAbAcVAAAAAAAAcwCjwgAAAAAAANgOKAAAAAAAANgMqgAAAAAAANgOKgAAAAAAAOYVwp4YU8br5/WJCuFPDCnhTrEhXCnhhTwp1iQrhTwwp4U6xIVwp4YU8KdYyK4U8MKeM1XrEhXCnhhTwp1iQrhTwwp4U6xIVwp4YU8KdYkK4U8MKeFOsZFcKeGFPHKp1iQrhTwwp4U6xIVwp4YU8KdYkK4U8MKeFOsSFcKeGFPCnWMiuFPDCnjNV6xIVwp4YU8KdYkK4U8MKeFOsSFcKeGFPCnWJCuFPDCnhTrHOA2+cAAAAAAAA2AyqAAAAAAAA2A4qAAAAAAAA2AyoAAAAAAAA5gFXhAAAAAAAAbAZVAAAAAAAAbAcVAAAAAAAAbAZUAAAAAAAAc9p5JaeSsN18/pG08ktPJWCnSNp5JaeSsFOkbTyS08lYKdI2nklp5KwU6YtPJLTyVhmq9I2nklp5KwU6RtPJLTyVgp0jaeSWnkrBTpG08ktPJWCnTFp5JaeSsOVTpG08ktPJWCnSNp5JaeSsFOkbTyS08lYKdI2nklp5KwU6YtPJLTyVhmq9I2nklp5KwU6RtPJLTyVgp0jaeSWnkrBTpG08ktPJWCnTmAUfPAAAAAAAAbAZVAAAAAAAAbAZVAAAAAAAAbAcUAAAAAAAAcwCrwgAAAAAAANgMqgAAAAAAANgMqgAAAAAAANgOKAAAAAAAAOYBV4QAAAAAAAGwGVQAAAAAAAGwGVQAAAAAAAGwHFAAAAAAAAH/9k=';
const loc={type:'venue',venueId:'galerie',buildingId:'building-25'};
const diego={id:'diego',photoPose:true,motionPhase:'active',plan:{kind:'work',place:'galerie'},x:1.2,z:4.4,heading:0};
const snap={actor:diego,location:loc,minute:660,render:()=>photograph};

test('only Diego’s camera at a live gallery station can produce a stored exposure, and throttles before rendering',()=>{
 const a=createResidentPhotoAlbum();
 let draws=0;const render=()=>{draws++;return photograph;};
 for(const actor of [{...diego,id:'remy'},{...diego,walking:true},{...diego,photoPose:false},{...diego,motionPhase:'arriving'}])assert.equal(a.take({...snap,actor,render}),null);
 assert.equal(a.take({...snap,location:{...loc,type:'apartment'},render}),null);
 assert.equal(draws,0);
 const p=a.take({...snap,render});
 assert.equal(p.image,photograph);
 assert.equal(draws,1);
 assert.equal(a.take({...snap,minute:700,render}),null);
 assert.equal(draws,1);
 assert.equal(a.take({...snap,minute:2100,render:()=>photograph.replace('image/jpeg','image/svg+xml')}),null);
 assert.equal(a.list().length,1);
 assert.deepEqual(diegoPhotoCamera(diego,loc,660).eye,[1.2,1.56,4.74]);
 assert.equal(diegoPhotoCamera(diego,loc,660).yaw,Math.PI);
});
test('originals may be seen at the gallery, but only Rémy with Diego at the library unlocks a persistent archive',()=>{
 const a=createResidentPhotoAlbum();const p=a.take(snap);
 assert.deepEqual(a.published(),[]);
 const delivery={minute:1490,curator:'remy',venue:'bibliotheque',present:true,photographerPresent:true};
 assert.equal(a.deposit(p.id,{...delivery,photographerPresent:false}),false);
 assert.equal(a.deposit(p.id,{...delivery,curator:'ada'}),false);
 assert.equal(a.deposit(p.id,{...delivery,minute:1}),false);
 assert.equal(a.deposit(p.id,delivery),true);
 assert.equal(a.deposit(p.id,delivery),false);
 assert.equal(a.published()[0].image,p.image);
 const s=a.snapshot();
 assert.equal(validateResidentPhotoAlbum(s),true);
 assert.deepEqual(createResidentPhotoAlbum(s).published(),a.published());
 const forged=structuredClone(s);forged.rows[0].image='data:image/jpeg;base64,abcd';
 assert.equal(validateResidentPhotoAlbum(forged),false);
 assert.equal(validDiegoJPEG(photograph),true);
});
test('photo pass rejects blank pixels, restores viewport and frame, and only encodes the offscreen camera pass',()=>{
 const prior={fb:{screen:true},viewport:[0,0,800,600],texture:{old:true},depth:{old:true}};
 const frame={fb:prior.fb,viewport:[...prior.viewport],texture:prior.texture,depth:prior.depth};
 let varied=false,drawn=0,encoded=0,deleted=0;
 const gl={
  FRAMEBUFFER_BINDING:1,VIEWPORT:2,TEXTURE_BINDING_2D:3,RENDERBUFFER_BINDING:4,FRAMEBUFFER_COMPLETE:5,
  getParameter(k){return k===1?frame.fb:k===2?[...frame.viewport]:k===3?frame.texture:frame.depth;},
  createFramebuffer:()=>({photo:true}),createTexture:()=>({}),createRenderbuffer:()=>({}),
  bindFramebuffer(_x,v){frame.fb=v;},bindTexture(_x,v){frame.texture=v;},bindRenderbuffer(_x,v){frame.depth=v;},
  viewport(...v){frame.viewport=v;},texImage2D(){},texParameteri(){},renderbufferStorage(){},framebufferTexture2D(){},framebufferRenderbuffer(){},
  checkFramebufferStatus:()=>5,
  readPixels(_x,_y,w,h,_fmt,_type,bytes){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const at=(y*w+x)*4;bytes.set([varied?(x+y)%256:1,varied?x%256:2,varied?y%256:3,255],at);}},
  deleteFramebuffer(){deleted++;},deleteTexture(){deleted++;},deleteRenderbuffer(){deleted++;}
 };
 const draw=(camera,w,h)=>{assert.ok(frame.fb.photo);assert.deepEqual(frame.viewport,[0,0,w,h]);assert.equal(camera.yaw,Math.PI);drawn++;return true;};
 const canvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),putImageData(out){assert.equal(out.data[0],179);}}),
  toDataURL(kind){assert.equal(kind,'image/jpeg');encoded++;return photograph;}};
 const context={actor:diego,location:loc,minute:660,draw,makeCanvas:()=>canvas};
 assert.equal(captureDiegoWorldPhoto(gl,context),null);
 varied=true;
 assert.equal(captureDiegoWorldPhoto(gl,context),photograph);
 assert.deepEqual(frame,prior);
 assert.equal(drawn,2);assert.equal(encoded,1);assert.equal(deleted,6);
});
test('capture errors cannot interrupt the album; seven eligible shifts do not exceed its six-shot save budget',()=>{
 const a=createResidentPhotoAlbum();
 assert.equal(a.take({...snap,render(){throw Error('capture failed');}}),null);
 for(let i=0;i<6;i++)assert.ok(a.take({...snap,minute:660+i*1440}));
 assert.equal(a.canTake({...snap,minute:660+6*1440}),false);
 assert.equal(a.take({...snap,minute:660+6*1440}),null);
 assert.equal(a.list().length,6);
 assert.equal(validateResidentPhotoAlbum(a.snapshot()),true);
});
test('separate shifts can exchange an actual photo at named terminals without pretending both people met',()=>{
 const a=createResidentPhotoAlbum(),pic=a.take(snap),destination='building-5';
 assert.ok(pic);
 assert.equal(a.transmitFromGallery(pic.id,{minute:662,location:loc,destination,present:true}),false);
 assert.equal(a.transmitFromGallery(pic.id,{minute:665,location:loc,destination,present:true}),true);
 assert.equal(a.published().length,0);
 const b=createResidentPhotoAlbum(a.snapshot());
 const file={minute:672,curator:'remy',venue:'bibliotheque',present:true,photographerPresent:false,buildingId:destination};
 assert.equal(b.deposit(pic.id,{...file,buildingId:'building-12'}),false);
 assert.equal(b.deposit(pic.id,file),true);
 assert.equal(b.published()[0].image,pic.image);
 assert.equal(validateResidentPhotoAlbum(b.snapshot()),true);
});

test('the Observatoire attributes a remote catalog entry to Rémy, not a visit by Diego',async()=>{
 const {readFile}=await import('node:fs/promises');
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const setup=src.slice(src.indexOf('diegoAlbum=createResidentPhotoAlbum('),src.indexOf('function diegoArchiveRoute('));
 const actions=new Map();
 const create=new Function('createResidentPhotoAlbum','stored','lastPhysicalAction',
  'let diegoAlbum;'+setup+';return diegoAlbum;');
 const before=create(createResidentPhotoAlbum,{},actions);
 const photo=before.take(snap),destination='building-5',capture=actions.get('diego');
 assert.ok(before.transmitFromGallery(photo.id,{minute:665,location:loc,destination,present:true}));
 const album=create(createResidentPhotoAlbum,{diegoAlbum:before.snapshot()},actions);
 const catalog={minute:672,curator:'remy',venue:'bibliotheque',present:true,buildingId:destination};
 assert.equal(album.deposit(photo.id,{...catalog,photographerPresent:false}),true);
 assert.equal(actions.get('diego'),capture,'publication cannot manufacture an in-person action');
 assert.equal(actions.get('remy').minute,672);assert.match(actions.get('remy').note,/catalogu/i);
 assert.doesNotMatch(actions.get('remy').note,/avec Diego/);
 const next=album.take({...snap,minute:2100});
 assert.ok(album.deposit(next.id,{...catalog,minute:2106,photographerPresent:true}));
 assert.match(actions.get('diego').note,/avec Rémy/);assert.equal(actions.get('remy').minute,2106);
 assert.equal(album.published().length,2);
});

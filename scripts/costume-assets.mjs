import {readdirSync} from 'node:fs';

// Production and local preview must serve exactly the same lazy assets.
const list=readdirSync(new URL('../public',import.meta.url)).sort();
const entries=pattern=>list.filter(file=>pattern.test(file)).map(file=>['/'+file,'public/'+file,'text/javascript; charset=utf-8']);
export const costumeAssetEntries=entries(/^costume-[a-z]+-data\.js$/);
export const wardrobeAssetEntries=entries(/^wardrobe-[a-z]+\d\d-(?:head|hair|top|hand|trousers|shoe)-data\.js$/);

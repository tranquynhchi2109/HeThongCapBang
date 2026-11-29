import {readFile,writeFile,rm} from 'node:fs/promises';
import {markup} from '../.prerender/prerender.js';
const path='dist/index.html';
const html=await readFile(path,'utf8');
if(!html.includes('<div id="root"></div>'))throw Error('Missing static render root');
await writeFile(path,html.replace('<div id="root"></div>','<div id="root" data-prerendered="true">'+markup+'</div>'));
await rm('.prerender',{recursive:true,force:true});
console.log('Pre-rendered indexable homepage into dist/index.html');

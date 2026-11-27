import {readdir, readFile, writeFile, mkdir, copyFile} from 'node:fs/promises';
import {extname} from 'node:path';

const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.ttf':'font/ttf','.svg':'image/svg+xml','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
const assets={};
const assetFiles = await readdir('assets', {recursive:true, withFileTypes:true});
const files = ['index.html', 'style.css', 'shop.js'];
for (const file of assetFiles) {
  if (file.isFile()) files.push(file.parentPath + '/' + file.name);
}
for (const file of files) {
  const url = '/' + file.replaceAll('\\', '/');
  assets[url] = [types[extname(file)], (await readFile(file)).toString('base64')];
}
const orders=await readFile('server/orders.mjs','utf8');
const worker=orders+'\nconst siteAssets='+JSON.stringify(assets)+';\n'+`
export default {
  async fetch(request,env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/orders') return placeOrder(request,env.DB);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405});
    const asset=siteAssets[path === '/' ? '/index.html' : path];
    if (!asset) return new Response('Not found',{status:404});
    const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(asset[1]),ch=>ch.charCodeAt(0));
    return new Response(bytes,{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff'}});
  }
};
`;
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js',worker);
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');

// Local checkout uses SQLite. Hosted checkouts use the Site's D1 binding.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {Readable} from 'node:stream';
import './build.mjs';
const {default:worker}=await import('../dist/server/index.js');
mkdirSync('.local',{recursive:true});
const db=new DatabaseSync('.local/orders.sqlite');
if (!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='orders'").get()) {
  db.exec(readFileSync('drizzle/0000_orders.sql','utf8'));
}
const binding={prepare(sql){const statement=db.prepare(sql);return {bind(...args){return {
  run:()=>statement.run(...args),first:()=>statement.get(...args)
};}};}};
const port=Number(process.env.PORT || 4189);
createServer(async(req,res)=>{
  try {
    const options={method:req.method,headers:req.headers};
    if (req.method!=='GET' && req.method!=='HEAD') Object.assign(options,{body:Readable.toWeb(req),duplex:'half'});
    const result=await worker.fetch(new Request('http://'+req.headers.host+req.url,options),{DB:binding});
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {res.writeHead(500);res.end();}
}).listen(port,'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:'+port));

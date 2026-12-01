import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, chmodSync, existsSync, readFileSync, rmSync, mkdtempSync } from 'node:fs'
import { resolve, sep } from 'node:path'
const root=process.cwd(), dist=resolve(root,'dist'),data=resolve(process.env.COMMERCE_DATA_DIR||resolve(root,'.commerce-data'))
if(Number(process.versions.node.split('.')[0])<24)throw Error('Node 24 required')
if(!existsSync(resolve(dist,'index.html')))throw Error('Missing built dist')
if(readFileSync(resolve(dist,'index.html'),'utf8').includes('name="tl-demo" content="true"'))throw Error('Do not deploy browser demo on cPanel')
if(data===dist||data.startsWith(dist+sep)||dist.startsWith(data+sep)||data.includes('/public_html/'))throw Error('Use a private data folder outside public web roots')
mkdirSync(data,{recursive:true,mode:0o700})
const tmp=mkdtempSync(resolve(data,'preflight-'));let db
try{db=new DatabaseSync(resolve(tmp,'check.sqlite'));db.exec('PRAGMA journal_mode=WAL; CREATE TABLE test(x INTEGER); INSERT INTO test VALUES(1)');if(db.prepare('SELECT x FROM test').get().x!==1)throw Error('SQLite write failed');console.log('OK: Node '+process.version+', private SQLite read/write, non-demo build')}finally{db?.close();rmSync(tmp,{recursive:true,force:true})}

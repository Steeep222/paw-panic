import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {output} from './build.mjs'
const app=(await import('data:text/javascript;base64,'+Buffer.from(output).toString('base64'))).default
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const DB={prepare(sql){
 const stmt=db.prepare(sql)
 return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}
}}
const port=Number(process.env.PORT||39581)
createServer(async(req,res)=>{
 const chunks=[]
 for await(const chunk of req)chunks.push(chunk)
 const body=chunks.length?Buffer.concat(chunks):undefined
 const response=await app.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,body}),{DB})
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))


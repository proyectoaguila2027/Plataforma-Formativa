import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {grant} from '../api/campus.js'
import api from '../api/campus.js'
if(!existsSync('.env.local')){
 const secret=()=>randomBytes(32).toString('base64url')
 writeFileSync('.env.local','AGUILA_ADMIN='+secret()+'\nAGUILA_SIGNING_KEY='+secret()+'\n',{mode:0o600})
}
process.loadEnvFile('.env.local')
if(existsSync('.local'))process.env.AGUILA_RESOURCES=readFileSync('.local','utf8')
const port=Number(process.env.PORT||5173)
const demo=grant(process.env.AGUILA_SIGNING_KEY)
const serve=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/api/campus'){
   req.saveLocal=async data=>{const json=JSON.stringify(data);writeFileSync('.local',json);process.env.AGUILA_RESOURCES=json}
   return api(req,res)
 }
 if(path==='/vista-estudiante' && req.headers.host==='localhost:'+port){
   res.writeHead(302,{Location:'/#acceso='+demo,'Cache-Control':'no-store'});return res.end()
 }
 if(vite)return vite.middlewares(req,res)
 const file=path==='/'?'index.html':/^\/src\/[a-zA-Z-]+\.(jsx?|css)$/.test(path)?path.slice(1):
   /^\/[a-zA-Z-]+\.(webp|png)$/.test(path)?'public'+path:''
 if(!file||!existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'css':'text/css','png':'image/png','webp':'image/webp','html':'text/html'}[file.split('.').pop()]||'text/javascript')+';charset=utf-8')
 let data=readFileSync(file)
 if(file==='index.html') data=data.toString().replace('main.jsx','offline.js')
 res.end(data)
})
const vite=existsSync('node_modules/vite')?await (await import('vite')).createServer({server:{middlewareMode:true,hmr:{server:serve}},appType:'spa'}):null
serve.listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port, vite?'React + Vite':'Vista local sin dependencias'))

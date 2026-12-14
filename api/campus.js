import {createHmac,randomBytes,timingSafeEqual,createHash} from 'node:crypto'
import {SYLLABUS_MODULES,SEMAFORO_SCENARIOS,RADAR_PROFILES} from '../server/course.js'
const digest=s=>createHash('sha256').update(s).digest()
const sign=(s,key)=>createHmac('sha256',key).update(s).digest('base64url').slice(0,24)
export function grant(secret,now=Date.now()){
  const id=randomBytes(10).toString('base64url')+'.'+Math.floor(now/1000+86400*180).toString(36)
  return id+'.'+sign(id,secret)
}
export function admitted(code,key,now=Date.now()){
  const [id,exp,mac,...rest]=code.split('.')
  return !rest.length && !!mac && parseInt(exp,36)*1000>now &&
    timingSafeEqual(digest(mac),digest(sign(id+'.'+exp,key)))
}
const providers=['docs.google.com','drive.google.com','www.canva.com','canva.com','youtu.be','www.youtube.com','youtube.com','meet.google.com','zoom.us','teams.microsoft.com']
export function validLink(s){
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&providers.includes(u.hostname)&&!u.port}
  catch{return false}
}
export default async function handler(req,res){
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'});res.end(JSON.stringify(data))}
  if(req.method!=='POST')return reply(405,{})
  const key=process.env.AGUILA_SIGNING_KEY, admin=process.env.AGUILA_ADMIN
  if(!key||key.length<32||!admin||admin.length<32||key===admin)return reply(503,{error:'La dirección todavía debe activar el acceso al campus.'})
  try{
    let body=req.body
    if(body===undefined){let raw='';for await(const part of req){raw+=part;if(raw.length>16000)return reply(413,{})}body=JSON.parse(raw)}
    if(typeof body==='string')body=JSON.parse(body)
    const {code,action}=body
    if(typeof code!=='string'||code.length>256)return reply(400,{error:'Revisa tu código.'})
    const director=timingSafeEqual(digest(code),digest(admin))
    if(!director&&!admitted(code,key))return reply(401,{error:'Código incorrecto o vencido. Pide uno nuevo a la dirección.'})
    if(action==='invite')return director?reply(200,{invite:grant(key)}):reply(403,{})
    const resources=JSON.parse(process.env.AGUILA_RESOURCES||'{}')
    if(action==='save'){
      if(!director)return reply(403,{})
      const {id,url,meeting}=body
      if(!/^m[1-6]$/.test(id)||[url,meeting].some(v=>typeof v!=='string'||v.length>1500||(v&&!validLink(v))))return reply(400,{error:'Usa enlaces HTTPS de Canva, Google, YouTube, Teams o Zoom.'})
      resources[id]={url,meeting}
      if(req.saveLocal) await req.saveLocal(resources)
      return reply(200,{resources,local:!!req.saveLocal})
    }
    return reply(200,{director,profile:digest(code).toString('hex').slice(0,24),resources,
      local:!!req.saveLocal,modules:SYLLABUS_MODULES.map(({guests,...mod})=>mod),
      scenarios:SEMAFORO_SCENARIOS,profiles:RADAR_PROFILES})
  }catch{return reply(400,{error:'No se pudo procesar el acceso. Consulta a la dirección.'})}
}

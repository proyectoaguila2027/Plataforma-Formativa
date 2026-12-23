import {promisify} from 'node:util'
import {scrypt,createHmac,randomBytes,timingSafeEqual,createHash} from 'node:crypto'
import {SYLLABUS_MODULES,SEMAFORO_SCENARIOS,RADAR_PROFILES} from '../server/course.js'
const derive=promisify(scrypt)
async function verifier(code,salt,key){
 const data=createHmac('sha256',key).update('direction:'+code).digest()
 return (await derive(data,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex')
}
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
  return runCampus(req,res,async()=>{
    if(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.VERCEL_ENV==='production'){
      return import('../server/cloud.js')
    }
    return null
  })
}
export async function runCampus(req,res,loadStore){
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'});res.end(JSON.stringify(data))}
  if(req.method!=='POST')return reply(405,{})
  const key=process.env.AGUILA_SIGNING_KEY, admin=process.env.AGUILA_ADMIN
  if(!key||key.length<32||!admin||admin.length<32||key===admin)return reply(503,{error:'La dirección todavía debe activar el acceso al campus.'})
  try{
    let body=req.body
    if(body===undefined){let raw='';for await(const part of req){raw+=part;if(raw.length>16000)return reply(413,{})}body=JSON.parse(raw)}
    if(typeof body==='string')body=JSON.parse(body)
    const {code,action}=body
    if(typeof code!=='string'||code.length>1024)return reply(400,{error:'Revisa tu código.'})
    const owner=timingSafeEqual(digest(code),digest(admin))
    let director=owner,session
    if(['keyStatus','setKey','removeKey'].includes(action)){
      if(!owner)return reply(403,{error:'Usa el código principal de Dirección.'})
      try{
        const db=await loadStore()
        if(action==='keyStatus')return reply(200,{enabled:!!await db.adminKey()})
        if(typeof body.primary!=='string'||!timingSafeEqual(digest(body.primary),digest(admin)))return reply(403,{error:'Confirma el código principal original.'})
        if(action==='removeKey'){await db.setAdminKey(null);return reply(200,{enabled:false})}
        const next=body.next
        if(typeof next!=='string'||next.trim()!==next||[...next].length<12||next.length>1024||/[\r\n]/.test(next)||next===admin||next===key||next.startsWith('AG-')||next.startsWith('DIR.')||admitted(next,key))
          return reply(400,{error:'Usa una frase distinta de 12 a 1024 caracteres, sin espacios en los extremos ni prefijos AG- o DIR.'})
        const salt=randomBytes(24).toString('hex')
        await db.setAdminKey({salt,verifier:await verifier(next,salt,key)})
        return reply(200,{enabled:true})
      }catch{return reply(503,{error:'No se pudo confirmar el cambio. Revisa el estado del acceso.'})}
    }
    if(!owner&&action!=='apply'&&(code.startsWith('DIR.')||(action==='login'&&code.length>=12&&!code.startsWith('AG-')&&!admitted(code,key)))){
      try{
        const db=await loadStore()
        if(code.startsWith('DIR.')){
          const [,until,mac,...extra]=code.split('.')
          if(!extra.length&&mac&&/^\d{13}$/.test(until)&&Number(until)>Date.now()){
            const record=await db.adminKey()
            director=!!record&&timingSafeEqual(digest(mac),digest(sign('session:'+record.salt+':'+until,key)))
            if(director)session=code
          }
        }else if(db?.adminKey){
          const source=req.headers?.['x-vercel-forwarded-for']||req.socket?.remoteAddress||'shared'
          if(!await db.allowAdminAttempt(sign('login:'+source,key)))return reply(429,{error:'Demasiados intentos. Vuelve a probar en diez minutos.'})
          const record=await db.adminKey()
          if(record&&timingSafeEqual(digest(record.verifier),digest(await verifier(code,record.salt,key)))){
            const until=Date.now()+8*3600000
            session='DIR.'+until+'.'+sign('session:'+record.salt+':'+until,key)
            director=true
          }
        }
      }catch{return reply(503,{error:'No se pudo comprobar el acceso. Usa el código principal o vuelve a intentarlo.'})}
    }
    const profile=digest(code).toString('hex').slice(0,24)
    if(['pushStatus','pushEnable','pushDisable','pushTest'].includes(action)){
      if(!director)return reply(403,{})
      try{
        const db=await loadStore()
        if(action==='pushStatus')return reply(200,await db.pushStatus(body.endpoint))
        if(action==='pushTest')return await db.notifyApplication(true)?reply(200,{ok:true}):reply(409,{error:'Activa los avisos primero.'})
        let device=null
        if(action==='pushEnable'){
          const {endpoint,keys}=body.subscription||{}
          if(typeof endpoint!=='string'||endpoint.length>3000||!/^https:\/\/(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)\/[^\s]+$/.test(endpoint)||
            !/^[A-Za-z0-9_-]{87}$/.test(keys?.p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(keys?.auth))return reply(400,{error:'Suscripción no compatible. Prueba Safari en iPhone o Chrome en Android.'})
          device={endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}}
        }
        await db.configurePush(device)
        return reply(200,{ok:true})
      }catch{return reply(503,{error:'No se pudo confirmar el aviso. Comprueba el permiso y vuelve a intentar.'})}
    }
    let registry
    if(['apply','enroll','importMail','roster','decide'].includes(action)||(!director&&/^AG-[A-Za-z0-9_-]{24}$/.test(code))){
      if(action!=='apply'&&!director&&['enroll','importMail','roster','decide'].includes(action))return reply(403,{})
      try{
        registry=await loadStore()
        if(action==='apply'||action==='enroll'||action==='importMail'){
          const alias=typeof body.alias==='string'?body.alias.trim().normalize('NFC'):''
          if(!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 _-]{1,31}$/.test(alias)||/\d{5}/.test(alias)||(action==='apply'&&body.confirmed!==true))return reply(400,{error:'Usa un alias de 2 a 32 caracteres sin datos de contacto y confirma la edad.'})
          if(action==='importMail'){
            const id=randomBytes(12).toString('hex')
            return await registry.importMail(id,alias)?reply(200,{ok:true}):reply(409,{error:'Ya existe una solicitud por correo con ese alias. Verifica la lista.'})
          }
          const invite='AG-'+randomBytes(18).toString('base64url')
          const source=req.headers?.['x-vercel-forwarded-for']||req.socket?.remoteAddress||'shared'
          const origin=action==='apply'?sign('registro:'+source,key):null
          if(!await registry.enroll(digest(invite).toString('hex').slice(0,24),alias,origin))return reply(429,{error:'Hay muchas solicitudes. Inténtalo en diez minutos.'})
          if(action==='apply'&&registry.notifyApplication){
            try{await registry.notifyApplication()}catch{console.warn('No se pudo entregar el aviso de postulación')}
          }
          return reply(200,{invite,ref: digest(invite).toString('hex').slice(0,8)})
        }
        if(action==='roster')return reply(200,{rows:await registry.roster()})
        if(action==='decide'){
          if(!/^[a-f0-9]{24}$/.test(body.id)||typeof body.id!=='string'||!['activo','rechazado','revocado'].includes(body.state))return reply(400,{error:'Cambio no válido.'})
          const invite=body.state==='activo'&&body.mail===true?'AG-'+randomBytes(18).toString('base64url'):undefined
          const newProfile=invite?digest(invite).toString('hex').slice(0,24):undefined
          return await registry.decide(body.id,body.state,newProfile)?reply(200,{ok:true,invite}):reply(409,{error:'El estado cambió. Actualiza la lista.'})
        }
        const entry=await registry.membership(profile)
        if(entry?.estado==='pendiente')return reply(403,{error:'Tu solicitud está pendiente de revisión. Conserva tu código.'})
        if(entry?.estado==='rechazado')return reply(403,{error:'Solicitud rechazada. Consulta a Dirección.'})
        if(entry?.estado!=='activo'||!(Date.parse(entry.vence)>Date.now()))return reply(403,{error:'Acceso inactivo o vencido. Consulta a Dirección.'})
      }catch{return reply(503,{error:'No se pudo consultar el registro. Inténtalo más tarde.'})}
    }
    if(!director&&!registry&&!admitted(code,key))return reply(401,{error:'Código incorrecto o vencido. Pide uno nuevo a la dirección.'})
    if(action==='invite')return director?reply(200,{invite:grant(key)}):reply(403,{})
    const defaults=JSON.parse(process.env.AGUILA_RESOURCES||'{}')
    if(action==='save'&&!director)return reply(403,{})
    if(action==='progress'&&(!Number.isInteger(body.done)||body.done<0||body.done>6))
      return reply(400,{error:'Avance no válido.'})
    const store=registry||await loadStore()
    if(!director&&!registry&&store?.membership){
      try{
        const linked=await store.membership(profile)
        if(linked&&(linked.estado!=='activo'||!(Date.parse(linked.vence)>Date.now())))return reply(403,{error:'Acceso inactivo o vencido. Consulta a Dirección.'})
      }catch{return reply(503,{error:'No se pudo comprobar tu acceso. Vuelve a intentarlo.'})}
    }
    const local=!!req.saveLocal&&!store
    const cloud=!!store
    if(action==='progress'){
      if(!store)return reply(503,{error:'La sincronización aún no está activa.'})
      try{
        const done=body.done?await store.advance(profile,body.done):await store.progress(profile)
        return reply(200,{done,cloud:true})
      }catch{return reply(503,{error:'Sincronización pendiente. Vuelve a intentarlo.'})}
    }
    if(action==='save'){
      const {id,url,meeting}=body
      if(typeof id!=='string'||!/^m[1-6]$/.test(id)||[url,meeting].some(v=>typeof v!=='string'||v.length>1500||(v&&!validLink(v))))return reply(400,{error:'Usa enlaces HTTPS de Canva, Google, YouTube, Teams o Zoom.'})
      if(store){
        try{
          const updated=await store.publish(id,url,meeting)
          return reply(200,{cloud:true,id,updated})
        }catch{return reply(503,{error:'No se confirmaron los cambios. Comprueba la conexión y vuelve a guardar.'})}
      }
      const resources={...defaults,[id]:{url,meeting}}
      if(local)await req.saveLocal(resources)
      return reply(200,{resources,local,cloud:false})
    }
    if(action&&action!=='login'&&action!=='refresh')return reply(400,{error:'Operación no válida.'})
    let state={resources:defaults,cloud,done:0,local,offline:false}
    if(store){
      try{
        const [links,done]=await Promise.all([store.resources(),director && action!=='refresh' ? store.progress(profile).catch(()=>0) : store.progress(profile)])
        state={...state,resources:{...defaults,...links},done}
      }catch{
        if(action==='refresh'||(director&&body.allowRecovery!==true))return reply(503,{error:'No se pudo consultar la nube. Vuelve a intentarlo en un momento.'})
        if(director)return reply(200,{director:true,recovery:true})
        state.offline=true
      }
    }
    if(action==='refresh')return reply(200,state)
    return reply(200,{director,owner,session,profile,...state,
      modules:SYLLABUS_MODULES.map(({guests,...mod})=>mod),
      scenarios:SEMAFORO_SCENARIOS,profiles:RADAR_PROFILES})
  }catch{return reply(400,{error:'No se pudo procesar el acceso. Consulta a la dirección.'})}
}

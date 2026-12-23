import {createClient} from '@supabase/supabase-js'
let client
function db(){
  if(!client){
    const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL
    const secret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY
    if(!url||!secret)throw Error('Faltan variables de Supabase')
    client=createClient(url,secret,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      global:{fetch:(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(7000)})}
    })
  }
  return client
}
function unwrap({data,error}){if(error)throw error;return data}
export async function resources(){
  const rows=unwrap(await db().from('aguila_recursos').select('modulo,url,meeting'))
  return Object.fromEntries(rows.map(({modulo,url,meeting})=>[modulo,{url,meeting}]))
}
export async function publish(modulo,url,meeting){
  const row=unwrap(await db().from('aguila_recursos')
    .upsert({modulo,url,meeting,actualizado:new Date().toISOString()},{onConflict:'modulo'})
    .select('modulo,url,meeting').single())
  return {url:row.url,meeting:row.meeting}
}
export async function progress(profile){
  const row=unwrap(await db().from('aguila_avance').select('completados').eq('perfil',profile).maybeSingle())
  return row?.completados??0
}
export async function advance(profile,done){
  return unwrap(await db().rpc('aguila_avanzar',{p_perfil:profile,p_total:done}))
}

export async function enroll(perfil,alias,origin){
 if(origin)return unwrap(await db().rpc('aguila_solicitar',{p_perfil:perfil,p_alias:alias,p_origen:origin}))
 unwrap(await db().from('aguila_alumnos').insert({perfil,alias,estado:'activo'}))
 return true
}
export async function membership(perfil){
 return unwrap(await db().from('aguila_alumnos').select('estado,vence').eq('perfil',perfil).maybeSingle())
}
export async function importMail(perfil,alias){
 const {error}=await db().from('aguila_alumnos').insert({perfil,alias,estado:'pendiente',correo_anterior:true})
 if(error?.code==='23505')return false
 if(error)throw error
 return true
}
export async function decide(perfil,estado,newProfile){
 const from=estado==='revocado'?'activo':'pendiente'
 const patch={estado,origen:null}
 if(estado==='activo')patch.vence=new Date(Date.now()+180*86400000).toISOString()
 if(newProfile)patch.perfil=newProfile
 let query=db().from('aguila_alumnos').update(patch).eq('perfil',perfil).eq('estado',from)
 if(estado==='activo')query=query.eq('correo_anterior',!!newProfile)
 return !!unwrap(await query.select('perfil').maybeSingle())
}
export async function roster(){
 const result=[]
 for(let start=0;;start+=200){
   const rows=unwrap(await db().from('aguila_alumnos').select('perfil,alias,estado,creado,vence,correo_anterior').order('creado',{ascending:false}).order('perfil').range(start,start+199))
   if(!rows.length)break
   const scores=unwrap(await db().from('aguila_avance').select('perfil,completados').in('perfil',rows.map(r=>r.perfil)))
   const totals=new Map(scores.map(r=>[r.perfil,r.completados]))
   result.push(...rows.map(r=>({...r,done:totals.get(r.perfil)||0})))
   if(rows.length<200)break
 }
 return result
}

export async function adminKey(){
 return unwrap(await db().from('aguila_direccion').select('salt,verifier').eq('id',1).maybeSingle())
}
export async function setAdminKey(value){
 if(value)unwrap(await db().from('aguila_direccion').upsert({id:1,...value}))
 else unwrap(await db().from('aguila_direccion').delete().eq('id',1))
}
export async function allowAdminAttempt(origin){
 return unwrap(await db().rpc('aguila_intento',{p_origen:origin}))
}

async function settings(){
 return unwrap(await db().from('aguila_avisos').select('claves,dispositivo').eq('id',1).maybeSingle())
}
export async function pushStatus(endpoint){
 let row=await settings()
 if(!row){
   const {default:push}=await import('web-push')
   unwrap(await db().from('aguila_avisos').upsert({id:1,claves:push.generateVAPIDKeys()},{ignoreDuplicates:true,onConflict:'id'}))
   row=await settings()
 }
 return {publicKey:row.claves.publicKey,enabled:!!row.dispositivo,here:!!endpoint&&row.dispositivo?.endpoint===endpoint}
}
async function deliver(row,device,message){
 const {default:push}=await import('web-push')
 await push.sendNotification(device,message,{TTL:3600,timeout:3500,urgency:'high',vapidDetails:{subject:'mailto:proyectoaguila2026@gmail.com',...row.claves}})
}
export async function configurePush(device){
 if(device)await deliver(await settings(),device,'test')
 unwrap(await db().from('aguila_avisos').update({dispositivo:device}).eq('id',1).select('id').single())
}
export async function notifyApplication(test=false){
 const row=await settings()
 if(!row?.dispositivo)return false
 try{await deliver(row,row.dispositivo,test?'test':'application');return true}
 catch(e){
   if([404,410].includes(e.statusCode))unwrap(await db().from('aguila_avisos').update({dispositivo:null}).eq('id',1).eq('dispositivo->>endpoint',row.dispositivo.endpoint))
   throw e
 }
}

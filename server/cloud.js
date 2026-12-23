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
export async function decide(perfil,estado){
 const from=estado==='revocado'?'activo':'pendiente'
 const patch={estado,origen:null}
 if(estado==='activo')patch.vence=new Date(Date.now()+180*86400000).toISOString()
 return !!unwrap(await db().from('aguila_alumnos').update(patch).eq('perfil',perfil).eq('estado',from).select('perfil').maybeSingle())
}
export async function roster(){
 const result=[]
 for(let start=0;;start+=200){
   const rows=unwrap(await db().from('aguila_alumnos').select('perfil,alias,estado,creado,vence').order('creado',{ascending:false}).order('perfil').range(start,start+199))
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

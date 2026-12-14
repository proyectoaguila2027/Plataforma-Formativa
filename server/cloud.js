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

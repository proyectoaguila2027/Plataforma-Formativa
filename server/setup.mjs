import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import postgres from 'postgres'
import {progress,advance,resources,membership,adminKey} from './cloud.js'

// Run in Vercel production only. A failed migration never replaces the active deployment.
if(process.env.VERCEL_ENV==='production'){
  const uri=process.env.POSTGRES_URL
  if(!uri)throw Error('Falta POSTGRES_URL en producción')
  const sql=postgres(uri,{prepare:false,max:1,connect_timeout:12,idle_timeout:10,ssl:'require',onnotice:()=>{}})
  const profile=randomBytes(12).toString('hex')
  const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8')
  let stage='esquema',created=false
  try{
    await sql.begin(async tx=>{
      await tx`select pg_advisory_xact_lock(289134494)`
      await tx.unsafe(schema).simple()
      const [security]=await tx`select not has_table_privilege('anon','public.aguila_recursos','UPDATE')
        and not has_table_privilege('anon','public.aguila_avance','SELECT')
        and not has_table_privilege('authenticated','public.aguila_avance','SELECT')
        and not has_table_privilege('anon','public.aguila_avisos','SELECT')
        and not has_table_privilege('authenticated','public.aguila_avisos','UPDATE')
        and not has_table_privilege('anon','public.aguila_direccion','SELECT')
        and not has_table_privilege('authenticated','public.aguila_direccion','UPDATE')
        and not has_function_privilege('anon','public.aguila_intento(text)','EXECUTE')
        and not has_table_privilege('anon','public.aguila_alumnos','SELECT')
        and not has_table_privilege('authenticated','public.aguila_alumnos','UPDATE')
        and not has_function_privilege('anon','public.aguila_solicitar(text,text,text)','EXECUTE')
        and not has_function_privilege('anon','public.aguila_avanzar(text,integer)','EXECUTE') as ok`
      if(!security.ok)throw Error('Grants')
    })
    console.log('Águila · Tablas y permisos comprobados')
    stage='lectura mediante Supabase'
    for(let n=0;n<6;n++){
      try{await resources();await progress(profile);await membership(profile);await adminKey();break}
      catch(error){if(n===5)throw error;await wait(1500)}
    }
    stage='sincronización'
    created=true
    if(await advance(profile,2)!==2||await advance(profile,1)!==2||await progress(profile)!==2||
       await progress(randomBytes(12).toString('hex'))!==0)throw Error('Progress mismatch')
    console.log('Águila · Sincronización, aislamiento y conservación del avance comprobados')
  }catch(e){
    const code=String(e.code||'').replace(/[^a-z0-9_]/gi,'').slice(0,25)
    console.error('No se pudo verificar Supabase en la fase de '+stage+' ('+code+')')
    process.exitCode=1
  }finally{
    if(created)await sql`delete from public.aguila_avance where perfil=${profile}`.catch(()=>{process.exitCode=1})
    await sql.end({timeout:3})
  }
}

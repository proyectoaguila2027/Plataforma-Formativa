import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {runCampus,grant} from '../api/campus.js'
const key=process.env.AGUILA_SIGNING_KEY=randomBytes(32).toString('hex')
const admin=process.env.AGUILA_ADMIN=randomBytes(32).toString('hex')
const a=grant(key), b=grant(key)
const links={},profiles=new Map()
const store={
  resources:async()=>({...links}),
  publish:async(id,url,meeting)=>links[id]={url,meeting},
  progress:async id=>profiles.get(id)||0,
  advance:async(id,total)=>{
    const newValue=Math.max(profiles.get(id)||0,total)
    profiles.set(id,newValue)
    return newValue
  }
}
function call(code,action,fields={},db=store){
  return new Promise(resolve=>{
    let status
    runCampus({method:'POST',body:{code,action,...fields}},{
      writeHead(s){status=s},
      end(data){resolve({status,...JSON.parse(data)})}
    },async()=>db)
  })
}
test('El servidor identifica a cada estudiante por su código e ignora perfiles enviados',async()=>{
  const p=(await call(b,'login')).profile
  assert.equal((await call(a,'progress',{profile:p,done:3})).done,3)
  assert.equal((await call(a,'login')).done,3)
  assert.equal((await call(b,'login')).done,0)
  assert.equal((await call(a,'progress',{done:1})).done,3)
  assert.equal((await call(a,'refresh')).done,3)
  assert(!profiles.has(a))
})
test('No se acepta avance fuera del programa ni acceso vencido',async()=>{
  for(const done of [-1,7,0.5,'1',null])assert.equal((await call(a,'progress',{done})).status,400)
  assert.equal((await call(grant(key,0),'progress',{done:1})).status,401)
})
test('La dirección puede publicar, modificar y retirar recursos para todos',async()=>{
  const data={id:'m3',url:'https://www.canva.com/design/test',meeting:'https://meet.google.com/test'}
  assert.equal((await call(a,'save',data)).status,403)
  assert.equal((await call(admin,'save',data)).cloud,true)
  assert.equal((await call(b,'login')).resources.m3.url,data.url)
  assert.equal((await call(a,'refresh')).resources.m3.meeting,data.meeting)
  await call(admin,'save',{...data,url:'',meeting:''})
  assert.equal((await call(a,'refresh')).resources.m3.url,'')
})
test('Una interrupción no se presenta como una publicación exitosa',async()=>{
  assert.equal((await call(b,'login',{},{})).offline,true)
  assert.equal((await call(b,'progress',{done:1},{})).status,503)
  assert.equal((await call(admin,'save',{id:'m2',url:'',meeting:''},{})).status,503)
})


test('Recuperación exclusiva para Dirección sin exponer materiales ni simular guardado',async()=>{
 const flags={allowRecovery:true}
 assert.deepEqual(await call(admin,'login',flags,{}),{status:200,director:true,recovery:true})
 assert.equal((await call('invalido','login',flags,{})).status,401)
 assert.equal((await call(a,'login',flags,{})).director,false)
 assert.equal((await call(admin,'login',{},{})).status,503)
 assert.equal((await call(admin,'refresh',flags,{})).status,503)
 assert.equal((await call(admin,'login',flags)).director,true)
})
test('Dirección puede gestionar enlaces si falla solo el avance',async()=>{
 const result=await call(admin,'login',{}, {...store,progress:async()=>{throw Error()}})
 assert.equal(result.director,true)
 assert.equal(result.done,0)
 assert.ok(result.resources)
})

test('Solicitud, aprobación, revocación, alta directa y rechazo',async()=>{
 const records=new Map()
 const db={...store,
   async enroll(id,alias,origin){records.set(id,{alias,estado:origin?'pendiente':'activo',vence:new Date(Date.now()+86400000).toISOString()});return true},
   membership:id=>records.get(id),
   roster:()=>[...records.values()],
   decide(id,state){records.get(id).estado=state;return true}
 }
 const req=(code,action='login',body={})=>call(code,action,body,db)
 const data={alias:'Prueba',confirmed:true}
 assert.equal((await req('','apply',{alias:'Prueba'})).status,400)
 const pending=await req('','apply',data)
 const id=[...records.keys()][0]
 assert.equal(pending.ref,id.slice(0,8))
 assert.equal((await req(pending.invite)).status,403)
 assert.equal((await req(a,'roster')).status,403)
 assert.equal((await req(a,'enroll',data)).status,403)
 assert.equal((await req(a,'decide',{id,state:'activo'})).status,403)
 assert.equal((await req(admin,'roster')).rows.length,1)
 await req(admin,'decide',{id,state:'activo'})
 assert.equal((await req(pending.invite)).director,false)
 await req(admin,'decide',{id,state:'revocado'})
 assert.equal((await req(pending.invite,'refresh')).status,403)
 assert.equal((await req(pending.invite,'progress',{done:1})).status,403)
 const direct=await req(admin,'enroll',data)
 assert.equal((await req(direct.invite)).status,200)
 const second=await req('','apply',data)
 await req(admin,'decide',{id:[...records.keys()].at(-1),state:'rechazado'})
 assert.equal((await req(second.invite)).status,403)
 assert.equal((await req(a)).status,200)
})

test('Código opcional de Dirección, cambios exclusivos del titular y revocación',async()=>{
 let stored=null
 const db={...store,adminKey:async()=>stored,setAdminKey:async v=>{stored=v},allowAdminAttempt:async()=>true}
 const req=(code,action='login',fields={})=>call(code,action,fields,db)
 const next=randomBytes(6).toString('hex')
 assert.equal((await req(admin,'setKey',{primary:admin,next:'short'})).status,400)
 assert.equal((await req(a,'setKey',{primary:admin,next})).status,403)
 assert.equal((await req(admin,'setKey',{primary:'wrong',next})).status,403)
 assert.equal((await req(admin,'setKey',{primary:admin,next})).enabled,true)
 assert(!JSON.stringify(stored).includes(next))
 const first=await req(next)
 assert(first.director&&!first.owner&&first.session)
 assert.equal((await req(first.session,'invite')).status,200)
 assert.equal((await req(first.session,'removeKey',{primary:admin})).status,403)
 assert.equal((await req(admin,'setKey',{primary:admin,next:next.repeat(5)})).enabled,true)
 assert.equal((await req(first.session,'refresh')).status,401)
 assert.equal((await req(next)).status,401)
 const second=await req(next.repeat(5))
 assert(second.director)
 assert.equal((await req(admin,'removeKey',{primary:admin})).enabled,false)
 assert.equal((await req(second.session,'invite')).status,401)
 assert((await req(admin)).owner)
 db.allowAdminAttempt=async()=>false
 assert.equal((await req(next)).status,429)
})

test('Avisos privados solo por solicitud confirmada y sin afectar la inscripción',async()=>{
 let sent=0,allowed=true
 const db={...store,enroll:async()=>allowed,notifyApplication:async()=>{sent++;throw Error('offline')},pushStatus:async()=>({enabled:false})}
 const data={alias:'Demo',confirmed:true}
 assert.equal((await call(a,'pushStatus',{},db)).status,403)
 assert.equal((await call(a,'pushEnable',{},db)).status,403)
 assert.equal((await call(a,'pushDisable',{},db)).status,403)
 assert.equal((await call(admin,'pushStatus',{},db)).status,200)
 assert.equal((await call(admin,'pushEnable',{subscription:{endpoint:'https://example.org'}},db)).status,400)
 await call(admin,'enroll',data,db)
 assert.equal(sent,0)
 assert.equal((await call('','apply',data,db)).status,200)
 assert.equal(sent,1)
 allowed=false
 assert.equal((await call('','apply',data,db)).status,429)
 assert.equal(sent,1)
})

test('La solicitud por correo no emite código hasta que Dirección aprueba',async()=>{
 let id,profile
 const db={...store,importMail:async ref=>{id=ref;return true},decide:async(ref,state,newId)=>{profile=newId;return ref===id},membership:async ref=>ref===profile?{estado:'activo',vence:'2035-01-01'}:null}
 assert.equal((await call(a,'importMail',{alias:'Demo'},db)).status,403)
 const r=await call(admin,'importMail',{alias:'Demo'},db)
 assert(r.ok&&!r.invite)
 const approved=await call(admin,'decide',{id,state:'activo',mail:true},db)
 assert.equal((await call(approved.invite,'login',{},db)).status,200)
})

test('Un código antiguo vinculado conserva su avance y respeta la revocación',async()=>{
 const code=grant(key)
 const db={...store,membership:async()=>null}
 await call(code,'progress',{done:2},db)
 db.membership=async()=>({estado:'activo',vence:'2035-01-01'})
 assert.equal((await call(code,'login',{},db)).done,2)
 db.membership=async()=>({estado:'revocado',vence:'2035-01-01'})
 assert.equal((await call(code,'login',{},db)).status,403)
 assert.equal((await call(code,'progress',{done:3},db)).status,403)
})

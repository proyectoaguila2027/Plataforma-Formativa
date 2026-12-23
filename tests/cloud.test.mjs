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

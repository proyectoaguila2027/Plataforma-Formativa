import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import handler,{admitted,grant,validLink} from '../api/campus.js'
const key=process.env.AGUILA_SIGNING_KEY=randomBytes(32).toString('hex')
const admin=process.env.AGUILA_ADMIN=randomBytes(32).toString('hex')
function call(body){
 return new Promise(resolve=>{let status;handler({method:'POST',body},{writeHead:s=>{status=s},end:data=>resolve({status,...JSON.parse(data)})})})
}
test('Un código es individual, vence y no funciona con otra clave',()=>{
 const code=grant(key)
 assert(admitted(code,key));assert(!admitted(code,admin))
 assert(!admitted(code,key,Date.now()+181*86400000))
 assert.notEqual(grant(key),code)
})
test('No se entrega el programa a visitantes',async()=>{
 const r=await call({code:''});assert.equal(r.status,401);assert(!r.modules)
})
test('Solo la dirección emite invitaciones y modifica recursos',async()=>{
 const {invite}=await call({code:admin,action:'invite'})
 const r=await call({code:invite})
 assert.equal(r.director,false);assert.equal(r.modules.length,7)
 assert.equal((await call({code:invite,action:'invite'})).status,403)
 assert.equal((await call({code:invite,action:'save'})).status,403)
 assert.equal((await call({code:admin,action:'save',id:'m1',url:'https://www.canva.com/design/test',meeting:''})).status,200)
})
test('Enlaces de clase y materiales',()=>{
 assert(validLink('https://meet.google.com/example'))
 assert(!validLink('ftp://example.org'))
 assert(!validLink('https://example.org'))
})
test('Si faltan secretos el campus permanece cerrado',async()=>{
 delete process.env.AGUILA_ADMIN
 assert.equal((await call({code:admin})).status,503)
 process.env.AGUILA_ADMIN=admin
})

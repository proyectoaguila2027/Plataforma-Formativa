import {paths} from './icons.js'
export const svg=(name,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'


const box=document.querySelector('#panel')
const $=q=>box.querySelector(q)
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(id,title,icon='ArrowRight',kind='gold')=>'<button type="button" class="btn '+kind+'" data-do="'+id+'">'+title+(icon?svg(icon,17):'')+'</button>'
const mail='proyectoaguila2026@gmail.com'
let auth=null,record,token='',timer,index,tab,step=0,attempt=0,version=0
const key=()=>'aguila-1-'+auth.profile
const clearClock=()=>{clearInterval(timer);timer=null}
function clear(){
 clearClock();auth=record=null;token='';box.replaceChildren();version++
}
box.addEventListener('close',clear)
box.addEventListener('click',e=>{if(e.target.closest('[data-do="close"]'))box.close()})
function paint(tag,title,body,wide=false){
 clearClock();version++
 box.className=wide?'wide':''
 box.innerHTML='<div class="sheet"><div class="panelhead"><div><p class="kicker">'+tag+'</p><h2 id="panelTitle" tabindex="-1">'+title+'</h2></div><button aria-label="Cerrar" data-do="close">'+svg('X',22)+'</button></div>'+body+'<p role="status" id="notice"></p></div>'
 if(!box.open)box.showModal()
 $('#panelTitle').focus({preventScroll:true});box.scrollTop=0
}
function notice(s){if($('#notice'))$('#notice').textContent=s}
function on(id,fn){const b=$('[data-do="'+id+'"]');if(b)b.onclick=fn}
async function request(action,params={}){
 const r=await fetch('/api/campus',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:action==='progress',body:JSON.stringify({action,code:token,...params})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('El servidor del campus no está disponible.')
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'No se pudo completar la operación.')
 return result
}
async function safe(f){
 const v=version
 try{await f(v)}catch(e){if(v===version)notice(e instanceof TypeError?'No hay conexión con el campus. Inténtalo otra vez.':e.message)}
}
async function copy(s){
 try{await navigator.clipboard.writeText(s);notice('Copiado al portapapeles.')}catch{notice('Selecciona y copia el texto manualmente.')}
}
function issuedCode(code){
 return '<label>Código privado · guarda una copia ahora<input readonly value="'+esc(code)+'"></label>'+btn('copy','Copiar código','Copy','ghost')
}
const aliasField='<label>Alias del estudiante<input name="alias" required minlength="2" maxlength="32" autocomplete="off" placeholder="Ej. Cóndor Azul"></label>'
function registration(){
 paint('Inscripción gratuita','Solicita tu cupo','<p>Usa un alias que Dirección pueda reconocer. Evita apellidos, teléfonos y correos. Guardamos el alias, estado y avance para gestionar tu participación. Para pedir cambios escribe a '+mail+'.</p><form>'+aliasField+'<label class="tick"><input type="checkbox" required>Confirmo que tengo entre 12 y 18 años. Si soy menor de edad, revisé la solicitud con mi apoderado.</label><button class="btn gold">Enviar solicitud</button></form>')
 $('form').onsubmit=e=>{
   e.preventDefault()
   const f=e.target
   safe(async v=>{
     f.querySelector('button').disabled=true
     try{
       const {invite,ref}=await request('apply',{code:'',alias:f.elements.alias.value,confirmed:true})
       if(version!==v)return
       paint('Solicitud pendiente','Guarda tu código','<p>Referencia para Dirección: <strong>'+esc(ref)+'</strong>. Este código se muestra una sola vez. Úsalo en «Ingresar al campus» para consultar el estado y entrar cuando Dirección te apruebe. No recibirás un correo.</p>'+issuedCode(invite))
       on('copy',()=>copy(invite))
     }finally{f.querySelector('button').disabled=false}
   })
 }
}
const studentStatus=r=>r.estado==='activo'&&Date.parse(r.vence)<=Date.now()?'vencido':r.estado
function accessSettings(){
 paint('Dirección','Código de administración','<div class="tile keybox"><h3>Acceso personalizado</h3><p id="key-state" role="status">Consultando estado…</p><p>Este código permite gestionar estudiantes y clases. Solo el código principal puede cambiarlo o desactivarlo. Conserva el original en privado.</p><form><label>Código principal actual<input name="primary" type="password" required autocomplete="current-password"></label><label>Nueva contraseña<input name="next" required type="password" autocomplete="new-password" maxlength="1024" minlength="12"></label><p>De 12 a 1024 caracteres. Usa una contraseña única. Evita los prefijos AG- y DIR.</p><label>Repite la contraseña<input name="repeat" required type="password" autocomplete="new-password" maxlength="1024"></label><p>Al sustituir la contraseña anterior se invalidan sus sesiones. Guarda la nueva antes de continuar.</p><button class="btn gold">Guardar código personalizado</button></form>'+btn('remove','Desactivar código personalizado',null,'ghost')+'</div>',true)
 const f=$('form'),remove=$('[data-do="remove"]'),submit=f.querySelector('button')
 desk('security',()=>!f.elements.next.value||window.confirm('¿Descartar la contraseña sin guardar?'))
 function change(action){
   const fields=f.elements
   if(action==='setKey'&&fields.next.value!==fields.repeat.value)return notice('Las contraseñas no coinciden.')
   if(action==='removeKey'&&(!fields.primary.reportValidity()||!window.confirm('¿Desactivar el código personalizado y conservar solo el principal?')))return
   notice('')
   remove.disabled=submit.disabled=true
   safe(async v=>{
     try{
       const result=await request(action,action==='keyStatus'?{}:{primary:fields.primary.value.trim(),next:action==='setKey'?fields.next.value:undefined})
       if(version!==v)return
       $('#key-state').textContent=result.enabled?'Código personalizado activo · Sesiones de 8 horas':'Solo está activo el código principal.'
       remove.hidden=!result.enabled
       if(action!=='keyStatus'){
         f.reset()
         notice(result.enabled?'Código guardado. Úsalo en Ingresar al campus.':'Código personalizado desactivado.')
       }
     }catch(e){if(v===version)$('#key-state').textContent='Vuelve a abrir esta sección para comprobar el estado.';throw e}
     finally{remove.disabled=submit.disabled=false}
   })
 }
 f.onsubmit=e=>{e.preventDefault();change('setKey')}
 on('remove',()=>change('removeKey'))
 change('keyStatus')
}
let showRequests=false
function openRequests(){
 if(!box.open){showRequests=true;showLogin();return}
 if(auth?.director){
   if($('.rail [data-do="go-requests"]')?.hasAttribute('aria-current'))$('[data-do="reload"]')?.click()
   else if($('[data-do="go-requests"]'))$('[data-do="go-requests"]').click()
   else notice('Hay una postulación nueva. Vuelve a Dirección para revisarla.')
 }else if(!auth)showRequests=true
}
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data==='open-requests')openRequests()})
function alerts(){
 paint('Dirección','Avisos al teléfono','<div class="tile"><h3>Nuevas postulaciones</h3><p>Recibe un aviso por solicitud sin mostrar el alias del estudiante. Solo un dispositivo recibe los avisos de Dirección a la vez.</p><p id="push-state" role="status">Comprobando el dispositivo…</p><div class="row" id="push-actions"></div></div><p class="hint">En iPhone, abre el campus en Safari, toca Compartir → Agregar a inicio y entra desde el ícono. En Android, abre el campus en Chrome. Permite las notificaciones cuando te lo pida el teléfono.</p>',true)
 desk('alerts')
 const v=version
 const state=$('#push-state'),actions=$('#push-actions')
 let reg,sub,info
 async function read(){
   const compatible='Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window
   if(compatible){
     reg=await navigator.serviceWorker.register('/avisos.js')
     await navigator.serviceWorker.ready
     sub=await reg.pushManager.getSubscription()
   }
   if(v!==version)return
   info=await request('pushStatus',{endpoint:sub?.endpoint})
   if(v!==version)return
   const here=info.here&&compatible&&Notification.permission==='granted'
   state.textContent=(here?'Avisos activos en este dispositivo.':info.enabled?'Hay un dispositivo registrado.':'Sin dispositivos registrados.')+(!compatible?' Este navegador no admite avisos aquí.':Notification.permission==='denied'?' Habilita las notificaciones del campus en los ajustes del teléfono.':'')
   actions.innerHTML=(compatible&&!here&&Notification.permission!=='denied'?btn('enable','Activar en este teléfono','Radio'):'')+(here?btn('test','Enviar prueba','Send','ghost'):'')+(info.enabled?btn('disable','Desactivar avisos','CirclePause','ghost'):'')
   on('enable',()=>run(async()=>{
     if(info.enabled&&!window.confirm('¿Reemplazar el dispositivo registrado por este teléfono?'))return
     if(await Notification.requestPermission()!=='granted'){notice('No se concedió permiso.');return}
     if(v!==version)return
     if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:info.publicKey})
     if(v!==version)return
     await request('pushEnable',{subscription:sub.toJSON()})
     if(v===version)notice('Avisos activados. Revisa la notificación de prueba.')
   }))
   on('test',()=>run(async()=>{await request('pushTest');if(v===version)notice('Prueba enviada. Comprueba el teléfono.')}))
   on('disable',()=>run(async()=>{
     if(!window.confirm('¿Dejar de enviar avisos al dispositivo registrado?'))return
     await request('pushDisable')
     if(sub&&info.here)await sub.unsubscribe()
     if(v===version)notice('Avisos desactivados.')
   }))
 }
 function run(task){
   safe(async()=>{
     actions.querySelectorAll('button').forEach(b=>b.disabled=true)
     try{await task();if(v===version)await read()}
     finally{actions.querySelectorAll('button').forEach(b=>b.disabled=false)}
   })
 }
 safe(read)
}
function desk(page,allow=()=>true){
 box.classList.add('desk')
 const items=[['home','Resumen','Compass',admin],['people','Estudiantes','Users',()=>students()],['requests','Solicitudes','ClipboardCheck',()=>students('pendiente')],['classes','Clases','MonitorPlay',classes],['report','Progreso','AudioLines',()=>admin(true)],['view','Vista de alumno','Eye',dashboard],['exit','Salir','LogOut',()=>box.close()]]
 items.splice(5,0,['alerts','Avisos','Radio',alerts])
 if(auth.owner)items.splice(5,0,['security','Seguridad','Lock',accessSettings])
 $('.sheet').insertAdjacentHTML('beforebegin','<aside class="rail" aria-label="Dirección"><div><img src="/icon.png" alt="">Proyecto Águila</div>'+items.map(([id,label,icon])=>'<button data-do="go-'+id+'" '+(page===id?'aria-current="page"':'')+'>'+svg(icon,18)+label+'</button>').join('')+'</aside>')
 items.forEach(([id,,,fn])=>on('go-'+id,()=>{if(page!==id&&allow())fn()}))
 $('.sheet').scrollTop=0
 $('.rail [aria-current]')?.scrollIntoView({inline:'nearest',block:'nearest'})
}
function admin(report=false){
 report=report===true
 paint('Dirección · Campus',report?'Progreso formativo':'Resumen general','<div class="dtools"><span id="stamp" role="status">Consultando el campus…</span>'+btn('update','Actualizar','RotateCcw','ghost')+'</div><div id="metrics"></div>',true)
 desk(report?'report':'home')
 const update=$('[data-do="update"]')
 async function load(reload=false){
   const v=version
   update.disabled=true
   $('#stamp').textContent='Consultando el campus…'
   const [roster,fresh]=await Promise.allSettled([request('roster'),reload?request('refresh'):{resources:auth.resources}])
   if(v!==version)return
   update.disabled=false
   if(fresh.status==='fulfilled')auth.resources=fresh.value.resources
   const ready=fresh.status==='fulfilled'?auth.modules.slice(0,6).filter(m=>auth.resources[m.id]?.url&&auth.resources[m.id]?.meeting).length:null
   if(roster.status==='rejected'){
     $('#stamp').textContent='No se pudo cargar el registro. Vuelve a intentarlo.'
     $('#metrics').innerHTML=btn('classes','Gestionar clases','MonitorPlay')
     on('classes',classes);return
   }
   const rows=roster.value.rows,active=rows.filter(r=>studentStatus(r)==='activo'),pending=rows.filter(r=>r.estado==='pendiente')
   const n=active.length,end=active.filter(r=>r.done===6).length,average=n?Math.round(100*active.reduce((a,r)=>a+r.done,0)/(6*n)):0
   $('#stamp').textContent=ready===null?'No se pudieron actualizar las clases.':'Actualizado a las '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})
   const cards=[['people','Activos',n,'Users'],['requests','Pendientes',pending.length,'Clock'],['report','Ruta completa',end,'Award'],['classes','Clases con ambos enlaces',ready===null?'—':ready+' / 6','MonitorPlay']]
   const stats='<div class="kpis">'+cards.map(([id,label,value,icon])=>'<button data-do="stat-'+id+'">'+svg(icon,19)+'<b>'+value+'</b><span>'+label+'</span></button>').join('')+'</div>'
   const chart='<div class="tile"><h3>Avance por módulo</h3><p>Estudiantes activos que completaron cada etapa</p>'+auth.modules.slice(0,6).map((m,i)=>{
     const hits=active.filter(r=>r.done>i).length
     return '<div class="dbar"><span>0'+(i+1)+' · '+esc(m.title)+'</span><b>'+hits+' / '+n+'</b><progress aria-label="'+esc(m.title)+'" max="'+(n||1)+'" value="'+hits+'"></progress></div>'
   }).join('')+'</div>'
   const ring='<div class="tile"><h3>Avance promedio</h3><div class="dial" style="--pct:'+average+'%"><b>'+(n?average+'%':'—')+'</b></div><p>'+(n?end+' de '+n+' completaron los seis módulos.':'Aún no hay estudiantes activos.')+'</p></div>'
   const todo='<div class="tile"><h3>Admisión</h3><p>'+(pending.length?pending.length+' por revisar.':'Sin solicitudes pendientes.')+'</p>'+btn('review',pending.length?'Revisar solicitudes':'Registrar estudiante','ArrowRight','ghost')+'</div>'
   const detail=report?'<div class="tile"><h3>Avance individual</h3>'+(!n?'<p>Sin registros activos.</p>':active.sort((a,b)=>a.done-b.done).map(r=>'<div class="dbar"><span>'+esc(r.alias)+' · '+esc(r.perfil.slice(0,8))+'</span><b>'+r.done+' / 6</b><progress aria-label="'+esc(r.alias)+'" value="'+r.done+'" max="6"></progress></div>').join(''))+'</div>':''
   $('#metrics').innerHTML=stats+'<div class="panes">'+chart+'<div>'+ring+todo+'</div></div>'+detail+'<p class="hint">El avance incluye solo registros activos con alias. Los códigos anteriores al registro quedan fuera de las estadísticas.</p>'
   cards.forEach(([id])=>on('stat-'+id,()=>{if(report&&id==='report')$('#metrics > .tile').scrollIntoView();else $('[data-do="go-'+id+'"]').click()}))
   on('review',()=>students(pending.length?'pendiente':''))
 }
 on('update',()=>load(true));load()
}
function students(filterBy=""){
 paint('Dirección','Estudiantes','<div class="row">'+btn('reload','Actualizar','RotateCcw','ghost')+'</div><h3>'+(filterBy?'Postulación por correo':'Alta directa')+'</h3><form>'+aliasField+'<button class="btn gold">'+(filterBy?'Registrar solicitud pendiente':'Crear acceso activo')+'</button></form><div id="issued"></div><hr><p id="counts" role="status">Cargando…</p><label>Buscar por alias o referencia<input id="search" type="search"></label><label>Estado<select id="filter"><option value="">Todos</option>'+['pendiente','activo','rechazado','revocado','vencido'].map(x=>'<option value="'+x+'">'+x+'</option>').join('')+'</select></label><p class="hint">En Solicitudes puedes registrar correos anteriores por alias. Al aprobarlos se genera el código para entregar en privado. Verifica el alias y la referencia antes de aprobar.</p><div id="list"></div>',true)
 desk(filterBy?'requests':'people',()=>!$('#issued').textContent||window.confirm('¿Guardaste el código? Al salir dejará de verse.'))
 $('#filter').value=filterBy
 const session=version
 let rows=[],seq=0
 const status=studentStatus
 function draw(){
   const q=$('#search').value.trim().toLowerCase(),filter=$('#filter').value
   const matches=rows.filter(r=>(!filter||status(r)===filter)&&(r.alias+' '+r.perfil.slice(0,8)).toLowerCase().includes(q))
   $('#counts').textContent=rows.filter(r=>status(r)==='pendiente').length+' pendientes · '+rows.filter(r=>status(r)==='activo').length+' activos · '+matches.length+' en pantalla'
   $('#list').innerHTML=matches.map(r=>{
     const st=status(r)
     const action=(label,to)=>'<button class="btn ghost" data-id="'+r.perfil+'" data-state="'+to+'">'+label+'</button>'
     return '<article class="example"><strong>'+esc(r.alias)+'</strong> · '+st+(r.correo_anterior?' · Correo':'')+'<p class="hint">Ref. '+r.perfil.slice(0,8)+' · '+new Date(r.creado).toLocaleDateString('es-CL')+'</p>'+(st==='activo'?'<p>'+r.done+' de 6 módulos · Vence el '+new Date(r.vence).toLocaleDateString('es-CL')+'</p><progress max="6" value="'+r.done+'"></progress>':'')+'<div class="row">'+(st==='pendiente'?action('Aprobar','activo')+action('Rechazar','rechazado'):st==='activo'?action('Revocar acceso','revocado'):'')+'</div></article>'
   }).join('')||'<p>No hay registros para esta selección.</p>'
 }
 function load(){
   const n=++seq
   return safe(async v=>{
     const data=await request('roster')
     if(v!==version||n!==seq)return
     rows=data.rows;draw()
   })
 }
 on('reload',load)
 $('#search').oninput=draw;$('#filter').onchange=draw
 $('#list').onclick=e=>{
   const b=e.target.closest('[data-state]')
   if(!b||b.disabled)return
   const row=rows.find(r=>r.perfil===b.dataset.id)
   if(!row||!window.confirm(b.textContent+' · '+row.alias+' ('+row.perfil.slice(0,8)+')?'))return
   safe(async()=>{
     b.disabled=true
     try{
       if(row.correo_anterior&&b.dataset.state==='activo'&&$('#issued').textContent&&!window.confirm('¿Ya guardaste el código anterior?'))return
       const {invite}=await request('decide',{id:row.perfil,state:b.dataset.state,mail:!!row.correo_anterior})
       if(invite&&session===version){
         $('#issued').innerHTML='<p>Entrega este código a '+esc(row.alias)+' por privado. No se envía automáticamente.</p>'+issuedCode(invite)
         on('copy',()=>copy(invite));$('#issued').scrollIntoView({block:'center'})
       }
       if(session===version){notice('Estado actualizado.');await load()}
     }finally{b.disabled=false}
   })
 }
 $('form').onsubmit=e=>{
   e.preventDefault()
   const f=e.target,b=f.querySelector('button'),alias=f.elements.alias.value.trim()
   if($('#issued').textContent&&!window.confirm('¿Guardaste el código anterior? Al continuar dejará de verse.'))return
   safe(async()=>{
     b.disabled=true
     try{
       if(filterBy){
         await request('importMail',{alias})
         if(session===version){f.reset();$('#filter').value='pendiente';$('#search').value='';notice('Solicitud registrada sin aprobar.');await load()}
         return
       }
       const {invite}=await request('enroll',{alias})
       if(session!==version)return
       $('#issued').innerHTML='<p>Acceso de '+esc(alias)+' válido por 180 días. Entrégalo en privado.</p>'+issuedCode(invite)
       on('copy',()=>copy(invite));f.reset();await load()
     }finally{b.disabled=false}
   })
 }
 load()
}
function syncStatus(){
 const el=$('#sync-status')
 if(!el||!auth)return
 el.textContent=!auth.cloud?'Avance guardado en este navegador.':
   auth.offline?'Sin conexión con la nube. Vuelve a sincronizar cuando tengas internet.':
   auth.pending?'Sincronizando avance…':'Avance sincronizado con tu código.'
}
function mergeProgress(done){
 const previous=record.done
 record.done=Math.max(record.done,done)
 auth.done=Math.max(auth.done||0,done)
 if(record.done!==previous)save()
 if($('#sync-status')&&record.done!==previous)dashboard()
}
async function syncProgress(){
 const current=auth
 if(!current?.cloud)return
 if(current.pending)return
 current.pending=true
 syncStatus()
 let failed=false
 try{
   do{
     const total=record.done
     const remote=await request('progress',{done:total})
     if(auth!==current)return
     if(!Number.isInteger(remote.done)||remote.done<total)throw Error('No se confirmó el avance')
     mergeProgress(remote.done)
   }while(record.done>current.done)
 }catch{failed=true}
 finally{
   if(auth===current){
     current.pending=false
     current.offline=failed
     syncStatus()
   }
 }
}
async function refreshCampus(){
 const current=auth
 if(!current?.cloud||current.refreshing)return
 current.refreshing=true
 const v=version
 try{
   const fresh=await request('refresh')
   if(auth!==current)return
   current.resources=fresh.resources
   current.offline=false
   mergeProgress(fresh.done)
   if(record.done>current.done)await syncProgress()
   if(auth===current&&v===version&&$('#live-links'))$('#live-links').innerHTML=classLinks(auth.modules[index])
 }catch{if(auth===current)current.offline=true}
 finally{
   current.refreshing=false
   if(auth===current)syncStatus()
 }
}
window.addEventListener('online',refreshCampus)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('#sync-status'))refreshCampus()})
async function login(code){
 await safe(async v=>{
   const data=await request('login',{code,allowRecovery:true})
   if(v!==version||!box.open)return
   if(data.recovery){
     paint('Dirección','Acceso confirmado','<p>El campus no pudo leer los datos en la nube. Para evitar cambios accidentales, la publicación está bloqueada hasta recuperar la conexión.</p><div class="row">'+btn('retry','Reintentar')+btn('close','Salir','LogOut','ghost')+'</div>')
     on('retry',async e=>{const button=e.currentTarget;button.disabled=true;await login(code);button.disabled=false})
     return
   }
   token=data.session||code;auth=data;delete auth.session
   try{record=JSON.parse(localStorage.getItem(key()))||{}}catch{record={}}
   record.done=Number.isInteger(record.done)?Math.min(6,Math.max(0,record.done)):0
   const old=record.done
   record.done=Math.max(old,data.done||0)
   if(record.done>old)save()
   if(auth.director&&showRequests)students('pendiente')
   else if(auth.director)admin()
   else dashboard()
   showRequests=false
   if(auth.cloud&&old>auth.done)syncProgress()
 })
}
function showLogin(){
 paint('Acceso privado','Ingresa al campus','<p>Usa tu código de estudiante o de Dirección. El campus abrirá el panel correspondiente. Tus apuntes se guardan solo en este navegador.</p><form><label>Código de acceso<input required maxlength="1024" name="code" type="password" autocomplete="current-password" placeholder="Pega tu código aquí"></label><button class="btn gold">Ingresar '+svg('ArrowRight',18)+'</button></form><button class="text" data-do="signup">Solicitar un cupo gratuito</button>')
 $('form').onsubmit=async e=>{e.preventDefault();const b=$('form button');b.disabled=true;await login(new FormData(e.target).get('code').trim());b.disabled=false}
 on('signup',registration)
}
function classes(){
 const options=auth.modules.slice(0,6).map((m,i)=>'<option value="'+m.id+'">'+(i+1)+'. '+esc(m.title)+'</option>').join('')
 const modules=auth.modules.slice(0,6)
 const summary='<div id="overview"></div><hr>'
 function overview(){
   const rows=modules.map(m=>auth.resources[m.id]||{})
   const complete=rows.filter(r=>r.url&&r.meeting).length
   const stats=[[complete,'Con ambos enlaces'],[rows.filter(r=>r.meeting).length,'Salas virtuales'],[rows.filter(r=>r.url).length,'Materiales']]
   $('#overview').innerHTML='<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:18px 0">'+stats.map(([n,label])=>'<div style="border:1px solid #d8b66955;border-radius:14px;padding:12px 8px;background:#d8b66909"><strong style="display:block;color:var(--gold);font-size:24px">'+n+'<small style="font-size:13px"> / 6</small></strong><span style="font-size:12px;overflow-wrap:anywhere">'+label+'</span></div>').join('')+'</div><h3>Estado de los módulos</h3><p class="hint">Selecciona un módulo para editar sus enlaces.</p><div class="lessons">'+modules.map((m,i)=>{
     const r=rows[i],ready=r.meeting&&r.url
     const status=ready?'Ambos enlaces guardados':r.meeting?'Falta material':r.url?'Falta sala virtual':'Sin enlaces'
     return '<button type="button" data-do="edit'+i+'"><small>0'+(i+1)+'</small><span style="flex:1;text-align:left">'+esc(m.title)+'<span style="display:block;font-size:12px;margin-top:4px;color:'+(ready?'#8ce2bc':'#eac681')+'">'+status+'</span></span>'+svg(ready?'BadgeCheck':'ChevronRight',18)+'</button>'
   }).join('')+'</div>'
   modules.forEach((m,i)=>on('edit'+i,()=>{
     if(!selectModule(m.id))return
     form.scrollIntoView({block:'center'})
     fields.meeting.focus({preventScroll:true})
   }))
 }
 paint('Dirección','Clases y materiales',summary+'<h3>Clases y presentaciones</h3><p class="hint">'+(auth.cloud?'Los enlaces se publican al guardar. Quienes ya están en el campus pueden actualizar su ruta o volver a abrir el módulo.':auth.local?'Los cambios se aplican a este servidor local.':'Sin una base de datos, debes publicar los enlaces mediante la variable AGUILA_RESOURCES de Vercel y volver a desplegar.')+'</p><form><label>Módulo<select name="id">'+options+'</select></label><label>Sala virtual<input type="url" name="meeting" placeholder="https://meet.google.com/…"></label><label>Presentación o video<input type="url" name="url" placeholder="https://www.canva.com/…"></label><button class="btn gold">'+(auth.cloud?'Publicar enlaces':auth.local?'Guardar enlaces':'Preparar configuración')+'</button></form><div id="config"></div><div class="row">'+btn('preview','Vista de estudiante','Eye','ghost')+btn('close','Salir','LogOut','ghost')+'</div>',true)
 const form=$('form'),fields=form.elements
 function fill(){const r=auth.resources[fields.id.value];fields.meeting.value=r?.meeting||'';fields.url.value=r?.url||''}
 let selected=fields.id.value
 function selectModule(id){
   fields.id.value=selected
   if(selected===id)return true
   const saved=auth.resources[selected]
   if((fields.meeting.value!==(saved?.meeting||'')||fields.url.value!==(saved?.url||''))&&!window.confirm('¿Descartar los cambios sin guardar y cambiar de módulo?'))return false
   fields.id.value=selected=id
   fill();notice('')
   return true
 }
 fill();fields.id.onchange=()=>selectModule(fields.id.value)
 overview()
 on('preview',dashboard)
 desk('classes',()=>{const saved=auth.resources[selected];return (fields.meeting.value===(saved?.meeting||'')&&fields.url.value===(saved?.url||''))||window.confirm('¿Descartar cambios sin guardar?')})
 form.onsubmit=e=>{e.preventDefault();safe(async v=>{
   const payload=Object.fromEntries(new FormData(form))
   const submit=form.querySelector('button')
   submit.disabled=true; notice('Guardando…')
   let r
   try{r=await request('save',payload)}finally{submit.disabled=false}
   if(v!==version)return
   if(r.cloud){
     auth.resources[r.id]=r.updated;overview()
     notice('Enlaces publicados para el módulo '+r.id.slice(1)+'.')
     return
   }
   auth.resources=r.local?r.resources:{...auth.resources,[fields.id.value]:r.resources[fields.id.value]}
   if(r.local)overview()
   if(!r.local)$('#config').innerHTML='<label>AGUILA_RESOURCES · pendiente de publicar<textarea readonly>'+esc(JSON.stringify(auth.resources))+'</textarea></label>'
   notice(r.local?'Enlaces guardados en el servidor local.':'Configuración preparada. Falta publicarla en Vercel.')
 })}
}
function dashboard(){
 const done=record.done
 paint('Mi campus',done===6?'¡Ruta completada!':'Tu ruta formativa',
 '<div class="barlabel"><b>'+done+' de 6 módulos</b><span>'+svg('Award',19)+' '+done+(done===1?' insignia':' insignias')+'</span></div><progress value="'+done+'" max="6"></progress>'+
 '<div class="lessons">'+auth.modules.map((m,i)=>'<button data-do="m'+i+'" '+(i>done?'disabled':'')+' class="'+(i===done?'current':'')+'"><small>'+(i===6?'★':'0'+(i+1))+'</small>'+esc(m.title)+svg(i<done?'BadgeCheck':i===done?'ChevronRight':'Lock',19)+'</button>').join('')+'</div><div class="syncbox"><span id="sync-status" role="status"></span>'+(auth.cloud?'<button class="text" data-do="refresh">'+svg('RotateCcw',15)+' Actualizar</button>':'')+'</div><p class="hint">Tus apuntes se guardan solo en este navegador. Descarga tu cuaderno si vas a cambiar de equipo. No incluyas datos personales.</p><div class="row">'+btn('export','Mi cuaderno','NotebookPen','ghost')+(auth.director?btn('admin','Dirección','ShieldCheck','ghost'):'')+btn('close','Salir','LogOut','ghost')+'</div>',true)
 for(let i=0;i<=done;i++)on('m'+i,()=>{index=i;tab=step=attempt=0;lesson()})
 on('admin',admin);on('export',download)
 on('refresh',refreshCampus);syncStatus()
}
const prompts=[
 ['¿Qué causa te mueve y por qué?'],
 ['Mi motor mental y mi frase ancla'],
 ['Comunica · Una pregunta que despierte curiosidad','Conecta · Una historia o evidencia','Transforma · Una acción concreta'],
 ['Yo observo…','Yo siento…','Yo propongo…'],
 ['¿Con qué pregunta recuperarías la atención?'],
 ['¿Qué conectó con tu audiencia?','¿Qué mejorarás la próxima vez?','Plan a 15 días · ¿Qué harás, cuándo, dónde y cómo comprobarás el resultado?']
]
const tests=[
 ['¿Qué ajuste te ayuda a proyectar tu voz sin forzarla?',['Acelerar cada frase','Apoyar la respiración y articular con claridad','Hablar siempre en el tono más alto'],1,'La proyección combina postura, aire y dicción. Prueba una pausa antes de la idea clave.'],
 ['Faltan treinta segundos para tu turno. ¿Qué podrías hacer?',['Respirar con calma, decir tu frase ancla y estabilizar tu postura','Cambiar todo el guion','Evitar mirar al público'],0,'Una rutina breve centra tu atención en la tarea. No necesitas eliminar todos los nervios.'],
 ['¿Qué cierre cumple la etapa Transforma?',['“Eso era todo”','“Me puse muy nervioso”','“Este viernes, trae una idea para mejorar el patio”'],2,'El cierre ofrece a la audiencia una acción concreta y realizable.'],
 ['¿Cuál es una observación sin juicio?',['“Nunca te importa el grupo”','“La presentación aún no tiene tu diapositiva”','“Eres irresponsable”'],1,'Describe un hecho que ambos puedan verificar. Después expresa tu emoción y propón un acuerdo.'],
 ['Te cuestionan un dato que no puedes verificar. ¿Cómo respondes?',['Reconozco el límite y me comprometo a verificarlo','Invento una cifra aproximada','Interrumpo para retomar el tema'],0,'Agradecer la pregunta y reconocer lo que falta protege la confianza del grupo.'],
 ['¿Qué plan se puede verificar en 15 días?',['Hablar mejor algún día','Tener más seguridad','Presentar el martes una propuesta al curso y anotar dos comentarios'],2,'Un plan verificable incluye una acción, un momento y una forma de reconocer el resultado.']
]
function save(){try{localStorage.setItem(key(),JSON.stringify(record));return true}catch{notice('No se pudo guardar en este navegador. Descarga tu cuaderno antes de salir.');return false}}
function download(){
 const text=['Proyecto Águila · Mi cuaderno',record.done+' de 6 módulos',...prompts.flatMap((items,i)=>['',auth.modules[i].title,...items.map((q,j)=>q+'\n'+(record[i+'-'+j]||'—'))])].join('\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));a.download='Mi-cuaderno-Aguila.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function clock(total){
 clearClock()
 let remaining=total*1000,until
 const draw=()=>{
   const s=Math.ceil(remaining/1000)
   $('#time').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 }
 const b=$('[data-do="play"]')
 function pause(){clearClock();b.textContent=remaining?'Iniciar':'Repetir'}
 on('play',()=>{
   if(timer){remaining=Math.max(0,until-Date.now());pause();return}
   if(!remaining)remaining=total*1000
   until=Date.now()+remaining;b.textContent='Pausar'
   timer=setInterval(()=>{remaining=Math.max(0,until-Date.now());draw();if(!remaining)pause()},150)
 })
 on('reset',()=>{remaining=total*1000;pause();draw()})
 pause();draw()
}
function simulator(){
 const sim=$('#sim')
 if(index===3){
  const sc=auth.scenarios[step]
  sim.innerHTML='<h3>Semáforo · '+esc(sc.tag)+'</h3><p>'+esc(sc.situation)+'</p><div class="example">'+esc(sc.quote)+'</div><div class="row">'+['Pasivo','Agresivo','Asertivo'].map((t,i)=>btn('sc'+i,t,'','ghost')).join('')+'</div><p id="diagnosis"></p>'+btn('another','Otro escenario','RotateCcw','ghost')
  ;['Pasivo','Agresivo','Asertivo'].forEach((t,i)=>on('sc'+i,()=>{
   $('#diagnosis').textContent=(t===sc.expected?'¡Correcto! ':'Revisa la reacción. ')+sc.diagnosis+' Prueba decir “Observo '+sc.model.observo+' Siento '+sc.model.siento+' Propongo '+sc.model.propongo+'”'
  }))
  on('another',()=>{step=(step+1)%auth.scenarios.length;simulator()})
 }
 if(index===4){
  const profiles=Object.values(auth.profiles),p=profiles[step%profiles.length],it=p.items[Math.floor(step/profiles.length)%p.items.length]
  sim.innerHTML='<h3>Radar de público · '+esc(p.label)+'</h3><div class="example">'+esc(it.q)+'</div><details><summary>Ver una pista</summary>'+esc(it.tip)+'</details>'+btn('another','Otra pregunta','RotateCcw','ghost')
  on('another',()=>{step++;simulator()})
 }
}
function classLinks(m){
 const r=auth.resources[m.id]||{}
 const link=(url,t)=>/^https:\/\//i.test(url||'')?'<a class="btn ghost" rel="noreferrer" target="_blank" href="'+esc(url)+'">'+t+svg('ArrowUpRight',17)+'</a>':''
 return '<div class="row">'+link(r.meeting,'Entrar a clase')+link(r.url,'Ver presentación')+'</div>'+(!r.url&&!r.meeting?'<p class="hint">'+(auth.offline?'Enlaces temporalmente no disponibles.':'La dirección aún no publica enlaces para esta sesión.')+'</p>':'')
}
function lesson(){
 const m=auth.modules[index]
 const back=btn('back','Mi ruta','ArrowLeft','ghost')
 if(index===6){
   paint('Hito 7 · Presencial','Cierre y graduación','<p>Ya tienes las seis insignias. Lleva tu plan de acción a la jornada de cierre. La dirección confirmará fecha, sede y entrega de certificados.</p><div class="example">'+esc(record['5-2']||'El plan queda en el equipo donde lo escribiste. Abre el módulo 6 en ese equipo para descargarlo.')+'</div><div class="row">'+back+btn('export','Descargar plan','NotebookPen')+'</div>')
   on('back',dashboard);on('export',download);return
 }
 const tabs='<div class="tabs">'+['Aprende','Practica','Evalúate'].map((t,i)=>'<button data-do="t'+i+'" class="'+(i===tab?'current':'')+'">'+(i+1)+'. '+t+'</button>').join('')+'</div>'
 let html=''
 if(tab===0){
  html='<p>'+esc(m.summary)+'</p><div id="live-links">'+classLinks(m)+'</div>'+'<h3>Ideas clave</h3><ol>'+m.axes.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ol>'
 }else if(tab===1){
  html='<h3>'+esc(m.practicalTitle.split('«').pop().replace('»',''))+'</h3><ol>'+m.practicalSteps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><div id="sim"></div>'+
   '<div class="timer"><strong id="time"></strong>'+btn('play','Iniciar','','ghost')+btn('reset','Reiniciar','RotateCcw','ghost')+'</div>'+
   (index===1||index===2?'<div class="row">'+btn('short',index===1?'Ritual · 30 s':'Escritura · 5 min','','ghost')+btn('long',index===1?'Visualización · 3 min':'Discurso · 90 s','','ghost')+'</div>':'')+
   '<p class="hint">El reloj es para ensayar. La plataforma no registra audio ni video.</p>'+prompts[index].map((q,j)=>'<label>'+q+'<textarea maxlength="2000" data-note="'+index+'-'+j+'">'+esc(record[index+'-'+j])+'</textarea></label>').join('')+'<p class="hint" id="autosave">Guardado automático en este navegador.</p>'
 }else{
  const [q,choices]=tests[index]
  html='<h3>'+q+'</h3><div class="choices">'+choices.map((c,i)=>'<button data-do="q'+i+'">'+c+'</button>').join('')+'</div><p id="feedback" role="status"></p><label class="tick"><input type="checkbox" id="practice">Realicé el desafío práctico y revisé mis apuntes.</label>'
 }
 paint('Módulo 0'+(index+1)+' de 6',esc(m.title),tabs+html+'<div class="row controls">'+back+btn('next',tab===0?'Ir a la práctica':tab===1?'Evaluarme':record.done>index?'Volver a la ruta':'Completar módulo')+'</div>',true)
 on('back',dashboard)
 if(tab===0&&auth.cloud)refreshCampus()
 for(let i=0;i<3;i++)on('t'+i,()=>{tab=i;lesson()})
 if(tab===1){
  clock(m.defaultDuration);simulator()
  on('short',()=>clock(index===1?30:300));on('long',()=>clock(m.defaultDuration))
  box.querySelectorAll('[data-note]').forEach(el=>el.oninput=()=>{record[el.dataset.note]=el.value;$('#autosave').textContent=save()?'Apuntes guardados en este navegador.':'No se pudo guardar.'})
 }
 attempt=-1
 if(tab===2)tests[index][1].forEach((_,i)=>on('q'+i,()=>{
   attempt=i
   box.querySelectorAll('.choices button').forEach((b,j)=>b.className=j===i?(i===tests[index][2]?'right':'wrong'):'')
   $('#feedback').textContent=(i===tests[index][2]?'¡Correcto! ':'Inténtalo de nuevo. ')+tests[index][3]
   notice('')
 }))
 on('next',()=>{
   if(tab<2){tab++;lesson();return}
   if(record.done>index)return dashboard()
   if(attempt!==tests[index][2])return notice('Responde correctamente la pregunta para avanzar.')
   if(!$('#practice').checked)return notice('Confirma que realizaste la práctica.')
   if(prompts[index].some((_,j)=>!record[index+'-'+j]?.trim()))return notice('Completa tu cuaderno en la pestaña Practica antes de avanzar.')
   record.done=Math.max(record.done,index+1)
   const ok=save();dashboard();syncProgress();notice('Insignia obtenida · '+m.leapTo+(ok?'':' · No se pudo guardar el cuaderno en el dispositivo.'))
 })
}
export function openPanel(action){if(action==='register')registration();else showLogin()}
export function autoLogin(){
 if(new URLSearchParams(location.search).get('panel')==='solicitudes'){
   history.replaceState(null,'',location.pathname)
   openRequests();return
 }
 if(location.hash.startsWith('#acceso=')){
   const code=location.hash.slice(8)
   history.replaceState(null,'',location.pathname)
   showLogin();login(code)
 }
}


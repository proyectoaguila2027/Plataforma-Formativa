self.addEventListener('push',event=>{
 const test=event.data?.text()==='test'
 event.waitUntil(self.registration.showNotification('Proyecto Águila',{
   body:test?'Avisos activados en este dispositivo.':'Nueva postulación. Toca para revisar las solicitudes.',
   icon:'/icon.png',data:{test}
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 const url=new URL('/?panel=solicitudes',self.location.origin)
 event.waitUntil((async()=>{
   const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
   const page=pages.find(p=>new URL(p.url).origin===url.origin)
   if(page){
     await page.focus()
     if(!event.notification.data?.test)page.postMessage('open-requests')
   }else await self.clients.openWindow(event.notification.data?.test?'/':url.href)
 })())
})

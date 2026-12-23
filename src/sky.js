export function sky(load){
 const canvas=document.querySelector('#stars'),ctx=canvas.getContext('2d'),scene=document.querySelector('.emblem')
 const panel=document.getElementById('panel')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let frame,start=0,stop,alive=true
 const stars=Array.from({length:570},()=>[Math.random(),Math.random(),Math.random()**4,Math.random()*7])
 function size(){canvas.width=canvas.clientWidth*1.25;canvas.height=canvas.clientHeight*1.25;draw(0)}
 function draw(t){
   const w=canvas.width,h=canvas.height
   ctx.clearRect(0,0,w,h)
   for(const [x,y,s,k] of stars){
    const gold=k>4.5
    ctx.fillStyle=gold?'#ffce76':'#bedbff'
    ctx.globalAlpha=(.21+.64*s)*(.74+.26*Math.sin(k+t*.001))*(x<.4?.46:1)
    ctx.beginPath();ctx.arc(w*x,h*((y-t*.000003*(.25+s)+10)%1),.52+s*1.18,0,7);ctx.fill()
   }
 }
 function loop(t){if(t-start>50){if(!panel?.open&&scrollY<innerHeight)draw(t);start=t}frame=requestAnimationFrame(loop)}
 function point(e){if(panel?.open)return;scene.style.setProperty('--x',((e.clientX/innerWidth-.5)*15)+'deg');scene.style.setProperty('--y',((.5-e.clientY/innerHeight)*12)+'deg')}
 size();window.addEventListener('resize',size)
 if(!reduced){
   frame=requestAnimationFrame(loop);window.addEventListener('pointermove',point)
   if(load)load().then(({mount})=>{if(alive)stop=mount(document.getElementById('space'))}).catch(()=>{})
 }
 return ()=>{alive=false;stop?.();cancelAnimationFrame(frame);removeEventListener('resize',size);removeEventListener('pointermove',point)}
}

import * as THREE from 'three'
export function mount(host){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(41,1,.1,30)
 camera.position.z=6
 host.appendChild(renderer.domElement)
 const size=()=>renderer.setSize(host.clientWidth,host.clientWidth)
 size()
 const rings=[]
 for(let i=0;i<3;i++){
   const pts=[]
   for(let a=0;a<420;a++){
     const t=a*Math.PI/210,r=1.78+i*.145+Math.random()*.06
     pts.push(Math.cos(t)*r,Math.sin(t)*r,(Math.random()-.5)*.19)
   }
   const g=new THREE.BufferGeometry()
   g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3))
   const points=new THREE.Points(g,new THREE.PointsMaterial({color:i===1?0x76bdff:0xfbd38a,size:i===1?.013:.009,transparent:true,opacity:.68,blending:THREE.AdditiveBlending}))
   scene.add(points);rings.push(points)
 }
 const dir=new THREE.Vector2()
 const move=e=>dir.set(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
 const panel=document.getElementById('panel')
 let last=0
 renderer.setAnimationLoop(t=>{
   if(panel?.open||t-last<32||scrollY>innerHeight)return
   last=t
   rings.forEach((o,i)=>{o.rotation.z=t*.00009*(i===1?-1:1);o.rotation.x=.4*Math.sin(t*.00048+i*2)+dir.y*.5;o.rotation.y=.28*Math.cos(i+t*.0006)+dir.x*.6})
   renderer.render(scene,camera)
 })
 addEventListener('resize',size);addEventListener('pointermove',move)
 return ()=>{renderer.setAnimationLoop(null);removeEventListener('resize',size);removeEventListener('pointermove',move);rings.forEach(o=>{o.geometry.dispose();o.material.dispose()});renderer.dispose();renderer.domElement.remove()}
}

import {page,connect} from './landing.js'
// Local, dependency-free renderer for the same view tree when npm is unavailable.
function h(tag,props,...children){
 const el=document.createElement(tag)
 for(const [key,value] of Object.entries(props||{})){
   if(key==='key'||value==null)continue
   if(key==='dangerouslySetInnerHTML')el.innerHTML=value.__html
   else if(key.startsWith('on'))el.addEventListener(key.slice(2).toLowerCase(),value)
   else el.setAttribute(key==='className'?'class':key,value)
 }
 el.append(...children.flat(Infinity).filter(x=>x!=null&&x!==false))
 return el
}
let menu=false,active=0
const render=()=>page(h,menu,m=>{menu=m;document.querySelector('header').replaceWith(render().querySelector('header'))},active,n=>{active=n;document.querySelector('.curriculum').replaceWith(render().querySelector('.curriculum'))})
document.querySelector('#root').append(render())
connect()

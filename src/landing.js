import {svg,openPanel,autoLogin} from './panel.js'
import {sky} from './sky.js'
export const topics=[
 ['Mic','Control corporal y verbal','Presenta tu causa en 45 segundos. Practica la postura, la mirada y las pausas con el método PITCH.'],
 ['Brain','Preparación mental','Ensaya una rutina breve para organizar tus ideas y recuperar el foco antes de hablar frente al curso.'],
 ['NotebookPen','Estructura del mensaje','Convierte una anécdota en un discurso de 90 segundos con una apertura, un argumento y una invitación a actuar.'],
 ['MessageCircle','Comunicación asertiva','Resuelve una diferencia con un compañero sin atacar ni quedarte en silencio. Practica cómo observar, expresar y proponer.'],
 ['Users','Manejo de audiencia','Aprende a recuperar la atención y a responder preguntas inesperadas con un simulador de público.'],
 ['Target','Paso a la acción y feedback','Prepara tu discurso final e identifica un lugar real donde pondrás en práctica lo aprendido en los 15 días siguientes al cierre.'],
 ['Award','Cierre y graduación','Nos reuniremos para compartir experiencias, presentar los planes de acción y entregar certificados. Fecha y sede por confirmar.']
]
const faq=[
 ['¿Quiénes pueden participar?','Jóvenes de 12 a 18 años. Puedes comenzar aunque nunca hayas dado un discurso. El programa es gratuito.'],
 ['¿Cómo consigo mi acceso al campus?','Solicita un cupo y guarda tu código privado. Ingresa con él para consultar tu solicitud. Cuando Dirección la apruebe, el mismo código abrirá el campus.'],
 ['¿Necesito estar en La Araucanía?','Los seis módulos se realizan en línea. Solo el encuentro de cierre es presencial. La sede y la fecha se comunicarán cuando estén confirmadas.'],
 ['¿Dónde se guarda mi avance?','Los módulos completados y las insignias se sincronizan con tu código personal. Usa el mismo código en cada equipo y no lo compartas. Tus apuntes quedan en el navegador en el que los escribiste. Descarga tu cuaderno antes de cambiar de equipo o borrar tus datos.'],
 ['¿Cómo obtengo el certificado?','La entrega se realizará en la jornada presencial. La dirección confirmará los requisitos de participación. Completar los ejercicios en la web no emite un certificado automático.']
]
export function page(h,menu,toggle,active,select,icons={}){
 const el=(tag,c,...kids)=>h(tag,{className:c},...kids)
 const icon=(name,size=20)=>icons[name]?h(icons[name],{size,strokeWidth:1.7,'aria-hidden':true}):h('span',{className:'ico',dangerouslySetInnerHTML:{__html:svg(name,size)}})
 const button=(c,action,...kids)=>h('button',{className:c,onClick:()=>{if(menu)toggle(false);openPanel(action)}},...kids)
 const logo=()=>h('a',{href:'#inicio',className:'logo'},h('img',{src:'/icon.png',alt:'',width:48,height:48}),el('span','', 'Proyecto ',el('b','','Águila')))
 const kicker=t=>el('p','kicker',t)
 const links=[['inicio','Inicio'],['programa','Programa'],['metodo','Metodología'],['preguntas','Preguntas frecuentes']]
 return el('div','site',
 h('header',{id:'inicio'},el('div','wrap nav',logo(),
 h('nav',{'aria-label':'Navegación',className:menu?'shown':''},...links.map(([id,t])=>h('a',{key:id,href:'#'+id,onClick:()=>toggle(false)},t))),
 button('btn entrance','login','Ingresar al campus',icon('ArrowUpRight',18)),
 h('button',{className:'hamb','aria-label':'Menú','aria-expanded':menu,onClick:()=>toggle(!menu)},icon(menu?'X':'Menu',24)))),
 h('main',null,
 el('section','hero',
 el('div','sky',h('canvas',{id:'stars','aria-hidden':true})),
 el('div','range'),
 el('div','wrap stage',
 el('div','intro',kicker('Oratoria y liderazgo juvenil'),
 h('h1',null,'Tu voz',h('br'), 'tiene ',h('em',null,'valor.')),
 el('p','lede','Aprende a hablar en público, conectar con tu audiencia y liderar cambios en tu comunidad.'),
 el('div','actions',button('btn gold','register','Quiero inscribirme',icon('ArrowUpRight',20)),h('a',{className:'btn ghost',href:'#programa'},icon('CirclePlay',20),'Ver programa'))),
 h('div',{className:'emblem','aria-hidden':true},
 el('div','orbit o1'),el('div','orbit o2'),el('div','orbit o3'),
 el('div','flashes',...Array.from({length:8},(_,i)=>h('i',{key:i}))),
 h('div',{id:'space'}),h('img',{className:'crest',alt:'',src:'/aguila.webp',width:1000,height:1000,fetchPriority:'high'})))),
 el('div','facts',el('div','wrap details',...[
 ['GraduationCap','100% gratuito','Sin costo de participación'],['Users','12 a 18 años','Para jóvenes'],['Video','6 módulos','Clases online en vivo'],['Award','Certificación','Cierre presencial']
 ].map(([i,v,l])=>h('div',{className:'fact',key:i},icon(i,31),el('div','',el('strong','',v),el('small','',l)))))),
 h('section',{id:'programa',className:'wrap block program'},
 el('div','',kicker('El programa'),h('h2',null,'Tu ruta ',h('em',null,'formativa')),el('p','copy','Seis clases en vivo, desafíos individuales y un encuentro presencial para llevar tu voz del ensayo a la acción.'),button('btn gold','register','Solicitar un cupo',icon('ArrowUpRight'))),
 el('div','curriculum',...topics.map(([i,t,body],n)=>h('article',{key:t,className:active===n?'selected':''},
 h('button',{'aria-expanded':active===n,onClick:()=>select(active===n?-1:n)},el('small','',n===6?'★':'0'+(n+1)),icon(i,22),t,icon('ChevronDown',18)),
 active===n?el('p','',body):null)))),
 h('section',{id:'metodo',className:'method'},el('div','wrap block',kicker('Metodología'),h('h2',null,'Comunica. Conecta. ',h('em',null,'Transforma.')),
 el('div','columns',...[
 ['AudioLines','Encuentra tu voz','Con V.I.D.A. entrenas cuatro pilares del habla en público. Voz, imagen, discurso y acción.'],
 ['Mic','Ensaya en vivo','Aplica el método PITCH en intervenciones breves. Trabaja la proyección de tu voz, la intención y la claridad de tus ideas.'],
 ['Feather','Lleva tu idea al mundo','Recibe comentarios de tus pares y diseña un plan para intervenir en tu colegio o comunidad durante los 15 días posteriores al cierre.']
 ].map(([i,t,b])=>h('article',{key:i},icon(i,32),h('h3',null,t),el('p','copy',b)))))),
 h('section',{id:'preguntas',className:'wrap block program'},el('div','',kicker('Antes de empezar'),h('h2',null,'Preguntas ',h('em',null,'frecuentes'))),
 el('div','faq',...faq.map(([q,a])=>h('details',{key:q},h('summary',null,q,icon('ChevronDown',18)),el('p','copy',a)))))),
 h('footer',null,el('div','wrap',logo(),h('a',{href:'mailto:proyectoaguila2026@gmail.com'},'proyectoaguila2026@gmail.com'),h('a',{href:'https://www.instagram.com/aguila_proyect/',rel:'noreferrer',target:'_blank'},'@aguila_proyect'),button('text','login','Campus',icon('ArrowUpRight',16)))))
}
export function connect(load){
 const end=sky(load)
 autoLogin()
 return end
}

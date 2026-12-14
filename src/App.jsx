import React,{useState,useEffect} from 'react'
import {ArrowUpRight, Menu, ArrowRight, Mic, Users, Award, Video, ChevronDown} from 'lucide-react'
import {page,connect} from './landing.js'
const icons={ArrowUpRight, Menu, ArrowRight, Mic, Users, Award, Video, ChevronDown}
export default function App(){
 const [menu,setMenu]=useState(false)
 const [active,setActive]=useState(0)
 useEffect(()=>connect(()=>import('./three.js')),[])
 return page(React.createElement,menu,setMenu,active,setActive,icons)
}

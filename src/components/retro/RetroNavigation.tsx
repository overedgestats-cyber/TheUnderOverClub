"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import styles from "./RetroShell.module.css";
const groups=[
 {name:"MAIN",items:[{href:"/",label:"Home",icon:"⌂"},{href:"/analysis",label:"Match Centre",icon:"▦"},{href:"/search",label:"Search",icon:"⌕"}]},
 {name:"PICKS",items:[{href:"/today",label:"Free Picks",icon:"◎"},{href:"/paid-picks",label:"Premium Picks",icon:"◆"},{href:"/statistics/free-picks",label:"Free Results",icon:"▥"},{href:"/statistics/paid-picks",label:"Premium Results",icon:"▥"},{href:"/predictions",label:"Prediction Archive",icon:"▤"}]},
 {name:"STATISTICS",items:[{href:"/statistics",label:"Statistics Centre",icon:"▥"},{href:"/statistics/leagues",label:"League Season Hubs",icon:"★"},{href:"/statistics/teams",label:"Team Statistics",icon:"◇"},{href:"/statistics/compare",label:"Team Comparison",icon:"⇄"}]},
 {name:"PREMIUM",items:[{href:"/premium",label:"Premium Analytics",icon:"◆"},{href:"/subscription",label:"Subscription",icon:"◇"}]},
 {name:"CLUB",items:[{href:"/guides",label:"Guides",icon:"▤"},{href:"/game",label:"Penalty Shootout",icon:"◉"},{href:"/about",label:"About Us",icon:"○"}]}
];
export default function RetroNavigation({signedIn,mobile=false}:{signedIn:boolean;mobile?:boolean}){
 const pathname=usePathname();const [open,setOpen]=useState(false);
 useEffect(()=>{setOpen(false)},[pathname]);
 const sections=groups.map(g=>g.name==="CLUB"?{...g,items:[...g.items,{href:signedIn?"/account":"/sign-in",label:signedIn?"My Account":"Sign in",icon:"◉"}]}:g);
 const all=sections.flatMap(g=>g.items);
 const active=all.filter(i=>i.href==="/"?pathname==="/":pathname===i.href||pathname.startsWith(i.href+"/")).sort((a,b)=>b.href.length-a.href.length)[0]?.href;
 const contents=<><form className={styles.navSearch} action="/search" method="get" onSubmit={()=>setOpen(false)}><input name="q" type="search" aria-label="Search football" placeholder="Search football…" maxLength={100} required/><button type="submit" aria-label="Submit search">⌕</button></form>{sections.map(g=><div key={g.name} className={styles.navGroup}><span className={styles.navGroupTitle}>{g.name}</span>{g.items.map(i=><Link key={i.href} href={i.href} prefetch={false} onClick={()=>setOpen(false)} aria-current={active===i.href?"page":undefined} className={active===i.href?styles.navItemActive:styles.navItem}><span className={styles.menuIcon} aria-hidden="true">{i.icon}</span>{i.label}</Link>)}</div>)}</>;
 if(mobile)return <div className={styles.mobileNav}><button type="button" className={styles.menuButton} aria-expanded={open} aria-controls="mobile-primary-navigation" onClick={()=>setOpen(v=>!v)}>{open?"Close":"Menu"} <span aria-hidden="true">{open?"×":"☰"}</span></button><nav id="mobile-primary-navigation" className={styles.mobileLinks} aria-label="Mobile navigation" hidden={!open}>{contents}</nav></div>;
 return <nav className={styles.sideNav} aria-label="Primary navigation">{contents}</nav>
}

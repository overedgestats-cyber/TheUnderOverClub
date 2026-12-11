"use client";
import {useState,useEffect,type ReactNode} from "react";
import styles from "./SeasonCards.module.css";
export default function SeasonTabs({sections}:{sections:{id:string;label:string;content:ReactNode}[]}){
 const [active,setActive]=useState(sections[0].id);
 useEffect(()=>{const read=()=>{const id=location.hash.slice(1);if(sections.some(s=>s.id===id))setActive(id)};read();window.addEventListener("hashchange",read);return()=>window.removeEventListener("hashchange",read)},[sections]);
 return <div><nav className={styles.tabs} aria-label="Season dashboard sections">{sections.map(s=><a key={s.id} href={"#"+s.id} aria-current={active===s.id?"location":undefined} onClick={()=>setActive(s.id)}>{s.label}</a>)}</nav>{sections.map(s=><div key={s.id} id={s.id} hidden={active!==s.id} className={styles.tabPanel}>{s.content}</div>)}</div>
}

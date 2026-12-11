"use client";
import styles from "@/app/premium/premium.module.css";
export default function ReportExport({title,columns,rows}:{title:string;columns:string[];rows:(string|number|null)[][]}){
 function download(){
  const quote=(v:string|number|null)=>{let s=v===null?"":String(v);if(typeof v==="string"&&/^[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const text=[columns,...rows].map(r=>r.map(quote).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF"+text],{type:"text/csv;charset=utf-8;"}));
  const a=document.createElement("a");a.href=url;a.download=title.replace(/[^a-zA-Z0-9_-]/g,"-")+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <button type="button" className={styles.button} onClick={download} disabled={!rows.length}>Download CSV (Excel compatible)</button>;
}

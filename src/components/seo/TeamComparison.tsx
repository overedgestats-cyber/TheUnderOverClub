"use client";
import { ClubBadge } from "@/components/football/FootballBadges";
import {useState} from "react";
import Link from "next/link";
import styles from "@/app/statistics/centre.module.css";
type Summary={n:number;wins:number;draws:number;losses:number;gf:number;ga:number;over:number;under:number;btts:number;clean:number;blank:number;over15:number;over35:number;halfGoal:number;halfSample:number};
type Club={id:number;name:string;league:string;path:string;samples:Record<string,Summary>};
const rate=(n:number,d:number)=>d?(100*n/d).toFixed(1)+"%":"—";
const average=(n:number,d:number)=>d?(n/d).toFixed(2):"—";
export default function TeamComparison({clubs}:{clubs:Club[]}){
 const [first,setFirst]=useState(String(clubs[0]?.id??""));
 const [second,setSecond]=useState(String(clubs[1]?.id??""));
 const [sample,setSample]=useState("season");
 const a=clubs.find(c=>String(c.id)===first),b=clubs.find(c=>String(c.id)===second);
 function values(s:Summary){return [String(s.n),s.wins+" / "+s.draws+" / "+s.losses,average(s.gf,s.n),average(s.ga,s.n),average(s.gf+s.ga,s.n),rate(s.over,s.n),rate(s.under,s.n),rate(s.btts,s.n),rate(s.clean,s.n),rate(s.blank,s.n),average(s.wins*3+s.draws,s.n),rate(s.over15,s.n),rate(s.n-s.over15,s.n),rate(s.over35,s.n),rate(s.n-s.over35,s.n),rate(s.halfGoal,s.halfSample)+" ("+s.halfSample+" sampled)"]}
 const labels=["Matches played","Wins / draws / losses","Goals scored per match","Goals conceded per match","Total goals per match","Over 2.5","Under 2.5","BTTS","Clean sheets","Failed to score","Points per match (match results)","Over 1.5","Under 1.5","Over 3.5","Under 3.5","First-half goal"];
 const inputStyle={width:"100%",padding:"12px",background:"#142630",color:"#f4f7fa",border:"1px solid #2a404b",borderRadius:8,font:"inherit"};
 return <section className={styles.panel}><div className={styles.grid}>{[{label:"First team",value:first,change:setFirst},{label:"Second team",value:second,change:setSecond}].map(s=><label key={s.label}>{s.label}<select style={inputStyle} value={s.value} onChange={e=>s.change(e.target.value)}>{clubs.map(c=><option key={c.id} value={c.id}>{c.name} · {c.league}</option>)}</select></label>)}</div><label style={{display:"block",margin:"16px 0"}}>Sample<select style={inputStyle} value={sample} onChange={e=>setSample(e.target.value)}><option value="season">Current season</option><option value="home">Home matches</option><option value="away">Away matches</option><option value="recent">Last five matches</option></select></label>
 {a&&b&&a.id!==b.id?<><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Metric</th><th><Link href={a.path}><ClubBadge id={a.id} size={36}/>{a.name}</Link></th><th><Link href={b.path}><ClubBadge id={b.id} size={36}/>{b.name}</Link></th></tr></thead><tbody>{labels.map((l,i)=><tr key={l}><th scope="row">{l}</th><td>{values(a.samples[sample])[i]}</td><td>{values(b.samples[sample])[i]}</td></tr>)}</tbody></table></div><h2 style={{marginTop:24}}>Goal trends comparison</h2>{["over","under","btts","clean"].map((k,i)=><div key={k} style={{marginTop:16}}><strong>{["Over 2.5","Under 2.5","BTTS","Clean sheets"][i]}</strong>{[a,b].map((c,j)=>{const s=c.samples[sample];const n=s[k as "over"|"under"|"btts"|"clean"];return <div key={c.id} style={{display:"grid",gridTemplateColumns:"minmax(70px,1fr) 2fr 60px",alignItems:"center",gap:8,marginTop:6}}><small><ClubBadge id={c.id} size={18}/>{c.name}</small><progress style={{width:"100%",accentColor:j?"#70b8f5":"#00e676"}} value={n} max={s.n||1} aria-label={c.name+" "+k}/><span>{rate(n,s.n)}</span></div>})}</div>)}</>:<p>Select two different clubs to compare their statistics.</p>}<p>Historical domestic league rates are not forecasts. Cross-league comparisons do not adjust for opponent strength. Points per match use match outcomes, not official deductions.</p></section>
}

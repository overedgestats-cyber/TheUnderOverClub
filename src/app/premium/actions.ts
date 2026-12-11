"use server";
import {clerkClient} from "@clerk/nextjs/server";
import {revalidatePath} from "next/cache";
import {requirePaidPageAccess} from "@/lib/auth/entitlement";
import {readPreferences} from "@/lib/premium/preferences";
import {premiumCompetitions} from "@/lib/premium/competitions";

export async function updatePreferences(form:FormData){
 const {userId}=await requirePaidPageAccess();
 const prefs=await readPreferences();
 const kind=form.get("kind"),value=String(form.get("value")??""),operation=form.get("operation");
 if(kind==="finder"){
  if(value.length>500)throw new Error("Invalid filter");
  const source=new URLSearchParams(value),allowed=["league","goals","btts","over","sample","homePpg","awayPpg","sort"];
  const clean=new URLSearchParams();
  for(const k of allowed){const v=source.get(k);if(v&&v.length<=60)clean.set(k,v);}
  prefs.finder=clean.toString();
 }else if(kind==="leagues"){
  if(!premiumCompetitions.some(l=>l.slug===value))throw new Error("Unknown league");
  prefs.leagues=operation==="remove"?prefs.leagues.filter(x=>x!==value):[...new Set([...prefs.leagues,value])].slice(0,28);
 }else if(kind==="teams"||kind==="matches"){
  const id=Number(value);if(!Number.isSafeInteger(id)||id<=0)throw new Error("Invalid selection");
  prefs[kind]=operation==="remove"?prefs[kind].filter(x=>x!==id):[...new Set([...prefs[kind],id])].slice(0,50);
 }else throw new Error("Invalid preference");
 const client=await clerkClient();
 await client.users.updateUserMetadata(userId,{privateMetadata:{footballDashboard:prefs}});
 revalidatePath("/premium");
}

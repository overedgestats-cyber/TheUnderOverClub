import "server-only";
import {currentUser} from "@clerk/nextjs/server";
export type Preferences={teams:number[];leagues:string[];matches:number[];finder:string};
const numbers=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter((x):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>0))].slice(0,50):[];
const strings=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter((x):x is string=>typeof x==="string"&&/^[a-z0-9-]{1,60}$/.test(x)))].slice(0,28):[];
export async function readPreferences():Promise<Preferences>{
 const user=await currentUser();
 const raw=user?.privateMetadata?.footballDashboard;
 const p=raw&&typeof raw==="object"?raw as Record<string,unknown>:{};
 return {teams:numbers(p.teams),leagues:strings(p.leagues),matches:numbers(p.matches),finder:typeof p.finder==="string"&&p.finder.length<=500?p.finder:""};
}

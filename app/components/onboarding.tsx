"use client";
import {useState} from "react";
import {Check} from "lucide-react";
import {roles,goals} from "../data/network";
import {Dialog} from "./ui";
export type Profile={name:string;roles:string[];goal:string;interest:string};
export const emptyProfile:Profile={name:"",roles:[],goal:"",interest:""};
export default function Onboarding({profile,close,finish,replayTutorial}:{profile:Profile;close:()=>void;finish:(p:Profile)=>void;replayTutorial:()=>void}) {
  const [step,setStep]=useState(1),[draft,setDraft]=useState(profile);
  const toggle=(r:string)=>setDraft(p=>({...p,roles:p.roles.includes(r)?p.roles.filter(x=>x!==r):[...p.roles,r]}));
  return <Dialog title="Profile & preferences" close={close}><div className="kicker">Profile &amp; preferences · Step {step} of 2</div>
    <h2>{step===1?"How are you involved?":"What brings you to Bridge?"}</h2>
    <form onSubmit={e=>{e.preventDefault();if(step===1)setStep(2);else finish({...draft,name:draft.name.trim()});}}>
    {step===1?<><label className="formlabel">Display name<input required maxLength={80} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} autoComplete="given-name" placeholder="Your name"/></label><fieldset><legend>Select all roles that apply</legend><div className="role-grid">{roles.map(r=><label className="choice" key={r}><input type="checkbox" checked={draft.roles.includes(r)} onChange={()=>toggle(r)}/>{r}</label>)}</div></fieldset></>:<><fieldset><legend>Choose your starting goal</legend>{goals.map(g=><label key={g} className="choice"><input required type="radio" name="goal" checked={draft.goal===g} onChange={()=>setDraft({...draft,goal:g})}/>{g}</label>)}</fieldset><label className="formlabel">Research interest<select value={draft.interest} onChange={e=>setDraft({...draft,interest:e.target.value})}><option value="">All research topics</option>{["Mobility & rehabilitation","Falls prevention","Care delivery"].map(t=><option key={t}>{t}</option>)}</select></label></>}
    <div className="form-actions">{step===2&&<button type="button" onClick={()=>setStep(1)}>Back</button>}<button className="primary" disabled={step===1?(!draft.roles.length||!draft.name.trim()):!draft.goal}>{step===1?"Continue":<><Check size={16}/>Open my workspace</>}</button></div></form>
    {step===1&&<button type="button" className="text-btn profile-tutorial-link" onClick={replayTutorial}>Replay tutorial</button>}
  </Dialog>;
}

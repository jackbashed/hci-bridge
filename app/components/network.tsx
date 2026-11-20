"use client";
import {useState,type FormEvent} from "react";
import {Building2,UserRound,MessageSquare,MapPin,Send,Plus,Mail,Handshake} from "lucide-react";
import {partners,kinds,type BoardPost} from "../data/network";
import {Dialog,Select,SearchBox,Empty,fmt} from "./ui";
import type {Profile} from "./onboarding";
export type Partner=typeof partners[number];
export type Reply={id:string;parent:string;author:string;date:number;message:string};
export type Inquiry={id:string;partner:string;author:string;date:number;message:string};
export type Workspace={posts:BoardPost[];replies:Reply[];sent:Inquiry[]};
export type Modal={kind:"profile"}|{kind:"new"}|{kind:"post";post:BoardPost}|{kind:"partner";partner:Partner}|{kind:"sent"};
export type Write=(payload:Record<string,string>)=>Promise<void>;
const priorities:Record<string,string>={"Researcher or trainee":"Pilot site","Clinician or practitioner":"Pilot site","Study coordinator":"Recruitment","Health system or pilot site":"Pilot site","Patient, caregiver or advocate":"Community input","Community organization":"Community input","Startup or industry partner":"Funding","Funder or investor":"Funding","Tech transfer team":"Funding"};
export function prioritiesFor(profile:Profile){return profile.roles.map(r=>priorities[r]).filter(Boolean);}
export function Directory({profile,open,sentCount,context}:{profile:Profile;open:(m:Modal)=>void;sentCount:number;context:string}) {
 const [q,setQ]=useState(""),[kind,setKind]=useState("");
 const wanted=prioritiesFor(profile);
 const list=partners.filter(p=>(!kind||p.focus===kind)&&Object.values(p).join(" ").toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>Number(wanted.includes(b.focus))-Number(wanted.includes(a.focus)));
 return <section><div className="section-head"><h2>Partner directory</h2><button onClick={()=>open({kind:"sent"})}><Mail size={16}/>Sent inquiries ({sentCount})</button></div>{context&&<p className="context">Exploring partners for <strong>{context}</strong></p>}
 <div className="tools"><SearchBox hint="Search by name, location, or capability" value={q} onChange={setQ}/><Select label="Partner capability" value={kind} onChange={setKind} options={kinds} placeholder="All capabilities"/></div><div className="list-meta">{list.length} partners{wanted.length>0?" · Ranked for your roles":""}</div>
 {list.map(p=><article className="network-row" key={p.id}><div className="entity-icon">{p.id==="jordan"?<UserRound/>:<Building2/>}</div><div><div className="eyeline">{p.type}</div><h3><button onClick={()=>open({kind:"partner",partner:p})}>{p.name}</button></h3><span className="location"><MapPin size={14}/>{p.location}</span><dl className="mini-facts"><div><dt>Can offer</dt><dd>{p.offer}</dd></div><div><dt>Still to confirm</dt><dd>{p.confirm}</dd></div></dl><button className="text-btn" onClick={()=>open({kind:"partner",partner:p})}>View partner</button></div></article>)}
 {!list.length&&<Empty><h3>No matching partners</h3><button onClick={()=>{setKind("");setQ("");}}>Clear filters</button></Empty>}</section>;
}
export function Board({data,open,profile}:{data:Workspace;open:(m:Modal)=>void;profile:Profile}) {
 const [q,setQ]=useState(""),[kind,setKind]=useState(""),[sort,setSort]=useState(profile.roles.length?"Relevant first":"Newest first"); const wanted=prioritiesFor(profile);
 const list=data.posts.filter(p=>(!kind||p.kind===kind)&&[p.title,p.author,p.offer,p.need].join(" ").toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>(sort==="Relevant first"?Number(wanted.includes(b.kind))-Number(wanted.includes(a.kind)):0)||b.date-a.date);
 return <section><div className="section-head"><h2>Open requests</h2><button className="primary" onClick={()=>open({kind:"new"})}><Plus size={17}/>Post a request</button></div><div className="tools"><SearchBox hint="Search requests or teams" value={q} onChange={setQ}/><Select label="Request type" value={kind} onChange={setKind} options={kinds} placeholder="All needs"/></div><div className="list-meta"><span>{list.length} requests</span><Select label="Request order" value={sort} onChange={setSort} options={["Newest first","Relevant first"]}/></div>
 {list.map(p=><article className="study-row" key={p.id}><div className="eyeline"><span className="square amber"/>{p.kind}<i/><span className="submeta">{fmt(p.date)}</span></div><h3><button onClick={()=>open({kind:"post",post:p})}>{p.title}</button></h3><div className="citation">{p.author}</div><p>{p.need}</p><button className="text-btn" onClick={()=>open({kind:"post",post:p})}><MessageSquare size={15}/>View request · {data.replies.filter(r=>r.parent===p.id).length} replies</button></article>)}
 {!list.length&&<Empty><h3>No requests found</h3><button onClick={()=>{setKind("");setQ("");}}>Clear filters</button></Empty>}</section>;
}
function ContactForm({mode,name,submit,initial=""}:{mode:"post"|"reply"|"contact";name:string;submit:(fields:Record<string,string>)=>Promise<void>;initial?:string}){
 const [busy,setBusy]=useState(false),[err,setErr]=useState(""),[id]=useState(()=>crypto.randomUUID());
 async function handle(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return; const form=e.currentTarget;
  const fields=Object.fromEntries(Array.from(new FormData(form).entries()).map(([k,v])=>[k,String(v).trim()]));
  if(Object.values(fields).some(v=>!v)){setErr("Fill in each field before continuing.");return;}
  setBusy(true);setErr("");try {await submit({...fields,id});}catch{setErr("Your update could not be confirmed. Try again.");}finally{setBusy(false);}
 }
 return <form onSubmit={handle}><label className="formlabel">Your name or team<input name="author" defaultValue={name} required maxLength={80} autoComplete="name"/></label>{mode==="post"?<>
 <label className="formlabel">Request title<input name="title" maxLength={140} required placeholder="e.g. Clinical site for a six-week pilot"/></label>
 <label className="formlabel">Type of help<select name="kind" required>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
 <label className="formlabel">What do you need?<textarea name="need" maxLength={1800} required rows={3}/></label>
 <label className="formlabel">What can your team provide?<textarea name="offer" maxLength={1800} required rows={3}/></label></>:<label className="formlabel">{mode==="reply"?"How can you help?":"Your inquiry"}<textarea name="message" defaultValue={initial} maxLength={1800} required rows={4} placeholder={mode==="reply"?"Describe what you can offer and your next step.":"Describe your project and what you need to confirm."}/></label>}
 {err&&<p role="alert" className="error">{err}</p>}<div className="form-actions"><button disabled={busy} className="primary"><Send size={15}/>{busy?"Saving…":mode==="post"?"Publish request":mode==="reply"?"Post reply":"Send demo inquiry"}</button></div></form>;
}
export function NetworkDialog({modal,close,data,write,profile,open,context}:{modal:Exclude<Modal,{kind:"profile"}>;close:()=>void;data:Workspace;write:Write;profile:Profile;open:(m:Modal)=>void;context:string}){
 const [compose,setCompose]=useState(false);
 if(modal.kind==="new")return <Dialog title="Post a request" close={close}><div className="kicker">Ask Board</div><h2>Post a request</h2><ContactForm mode="post" name={profile.name} submit={async f=>{await write({...f,op:"post"});close();}}/></Dialog>;
 if(modal.kind==="sent")return <Dialog title="Sent inquiries" close={close}><div className="kicker">Matching</div><h2>Sent inquiries</h2><p className="muted">Inquiries in this demo workspace are recorded here.</p>{data.sent.length?data.sent.map(s=><article className="reply" key={s.id}><div className="eyeline">{fmt(s.date)}</div><h3>{partners.find(p=>p.id===s.partner)?.name}</h3><p>{s.message}</p><small>From {s.author}</small></article>):<Empty>Your sent inquiries will appear here after you contact a demo partner.</Empty>}</Dialog>;
 if(modal.kind==="partner"){const p=modal.partner;return <Dialog title={p.name} close={close}><div className="kicker">{p.type} · Demo partner</div><h2>{p.name}</h2><span className="location"><MapPin size={15}/>{p.location}</span><p className="lead-text">{p.summary}</p><dl className="facts"><div><dt>Can offer</dt><dd>{p.offer}</dd></div><div><dt>Still to confirm</dt><dd>{p.confirm}</dd></div><div><dt>Contact</dt><dd>{p.contact} · {p.role}</dd></div></dl>{compose?<ContactForm mode="contact" name={profile.name} initial={context?"I’m exploring a project related to “"+context+"”. ":""} submit={async f=>{await write({...f,op:"contact",partner:p.id});open({kind:"sent"});}}/>:<button className="primary" onClick={()=>setCompose(true)}><Handshake size={17}/>Contact partner</button>}</Dialog>}
 const p=modal.post; const responses=data.replies.filter(r=>r.parent===p.id);
 return <Dialog title={p.title} close={close}><div className="kicker">{p.kind} · {fmt(p.date)}</div><h2>{p.title}</h2><div className="citation">{p.author}</div><dl className="facts"><div><dt>Team needs</dt><dd>{p.need}</dd></div><div><dt>Team provides</dt><dd>{p.offer}</dd></div></dl><h3>Replies ({responses.length})</h3>{responses.map(r=><div className="reply" key={r.id}><strong>{r.author}</strong><small>{fmt(r.date)}</small><p>{r.message}</p></div>)}{compose?<ContactForm mode="reply" name={profile.name} submit={async f=>{await write({...f,op:"reply",parent:p.id});setCompose(false);}}/>:<button className="primary" onClick={()=>setCompose(true)}><MessageSquare size={16}/>Offer help</button>}</Dialog>
}

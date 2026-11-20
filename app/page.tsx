"use client";
import {useEffect,useRef,useState} from "react";
import {LibraryBig,UsersRound,MessageSquareText,UserRound,ChevronDown,BookOpen,Layers3,Bookmark,Plus,Check,Settings2,Compass} from "lucide-react";
import Onboarding,{emptyProfile,type Profile} from "./components/onboarding";
import {Research,StudyDialog,type Paper,topics} from "./components/research";
import {Directory,Board,NetworkDialog,prioritiesFor,type Modal,type Workspace} from "./components/network";
import {seededPosts,partners,goals} from "./data/network";
import { workspaceRequest } from "./workspace";
import { SubmitResearch } from "./components/submit-research";
import catalog from "./data/studies.json";

const pages=[{key:"library",name:"Research library",icon:LibraryBig},{key:"matching",name:"Matching",icon:UsersRound},{key:"asks",name:"Ask Board",icon:MessageSquareText}] as const;
type View=typeof pages[number]["key"];
const headings={library:["Research library","Explore the evidence and find research that fits your practice."],matching:["Matching","Find people and organizations with the resources your project needs."],asks:["Ask Board","Share a specific research need or offer your team’s help."]};
const feature="Mobility & rehabilitation";
function currentView():View{return pages.find(p=>"#"+p.key===location.hash)?.key||"library";}
function readLocal(key:string,fallback:unknown){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}}
export default function Home(){
 const [view,setView]=useState<View>("library"),[profile,setProfile]=useState<Profile>(emptyProfile),[saved,setSaved]=useState<string[]>([]),[topic,setTopic]=useState(""),[onlySaved,setOnlySaved]=useState(false);
 const [modal,setModal]=useState<Modal|null>(null),[paper,setPaper]=useState<Paper|null>(null),[context,setContext]=useState(""),[toast,setToast]=useState(""),[err,setErr]=useState(false);
 const [submitting,setSubmitting]=useState(false);
 const [lastPublished,setLastPublished]=useState("");
 const [submitted,setSubmitted]=useState<Paper[]>([]);
 const refreshVersion=useRef(0);
 const studies=[...catalog,...submitted];
 function onPublished(p:Paper){
   refreshVersion.current++;
   setSubmitted(previous=>[p,...previous.filter(item=>item.id!==p.id)]);
   setSubmitting(false);setLastPublished(p.id);setPaper(p);setOnlySaved(false);setTopic("");setToast("Paper published to the library");
 }
 const [data,setData]=useState<Workspace>({posts:seededPosts,replies:[],sent:[]});
 async function refresh(){const version=++refreshVersion.current;const res=await workspaceRequest({cache:"no-store"});if(!res.ok)throw Error();const next=await res.json() as Workspace & {papers?:Paper[]};if(version!==refreshVersion.current)return;setData(next);setSubmitted(next.papers??[]);setErr(false);}
 useEffect(()=>{const p=readLocal("bridge-profile-v1",emptyProfile);if(p&&Array.isArray(p.roles)){setProfile(p);setTopic(p.interest||"");}const ids=readLocal("bridge-saved-v1",[]);if(Array.isArray(ids))setSaved(ids);setView(currentView());
 const hash=()=>{setSubmitting(false);setView(currentView());setModal(null);setPaper(null);window.scrollTo(0,0);};window.addEventListener("hashchange",hash);
 const reload=()=>{refresh().catch(()=>setErr(true));};reload();window.addEventListener("focus",reload);return()=>{window.removeEventListener("hashchange",hash);window.removeEventListener("focus",reload);};},[]);
 useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(""),3500);return()=>clearTimeout(id);}},[toast]);
 function go(v:View){setPaper(null);setModal(null);setView(v);if(location.hash!=="#"+v)history.pushState(null,"","#"+v);window.scrollTo({top:0});}
 function toggle(id:string){const next=saved.includes(id)?saved.filter(s=>s!==id):[...saved,id];setSaved(next);localStorage.setItem("bridge-saved-v1",JSON.stringify(next));setToast(next.includes(id)?"Study saved to your library":"Study removed from saved");}
 function finish(p:Profile){localStorage.setItem("bridge-profile-v1",JSON.stringify(p));setProfile(p);setTopic(p.interest);setOnlySaved(false);setContext("");go(p.goal===goals[0]?"library":p.goal===goals[2]?"matching":"asks");setToast("Workspace preferences saved");}
 async function write(f:Record<string,string>){const res=await workspaceRequest({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(f)});if(!res.ok)throw Error();await refresh();setToast(f.op==="post"?"Request posted":f.op==="reply"?"Reply posted":"Inquiry recorded");}
 function filterTopic(t:string){setTopic(t);setOnlySaved(false);setTimeout(()=>document.getElementById("results")?.scrollIntoView({behavior:"smooth",block:"start"}),10);}
 const wanted=prioritiesFor(profile);const spotlight=partners.find(p=>wanted.includes(p.focus))||partners[0];
 return <><a className="skip" href="#workspace">Skip to workspace</a><header className="top"><div className="nav-inner"><a className="wordmark" href="#library" onClick={e=>{e.preventDefault();go("library");}}><img src="./favicon.svg" alt=""/>Bridge</a><nav aria-label="Workspace">{pages.map(({key,name,icon:Icon})=><a key={key} href={"#"+key} aria-current={view===key?"page":undefined} onClick={e=>{e.preventDefault();go(key);}} className={view===key?"active":""}><Icon size={17}/>{name}</a>)}</nav><button className="profile-nav" onClick={()=>setModal({kind:"profile"})}><span className="avatar">{profile.name?profile.name.slice(0,1).toUpperCase():<UserRound size={16}/>}</span><span>{profile.name||"My profile"}</span><ChevronDown size={14}/></button></div></header>
 <main className="wrap" id="workspace"><div className="page-intro"><div><h1>{headings[view][0]}</h1><p>{headings[view][1]}</p></div>{view==="library"&&<div className="library-actions"><button className="primary" onClick={()=>setSubmitting(true)}><Plus size={16}/>Submit research</button><button className="saved-short" onClick={()=>{setTopic("");setOnlySaved(true);setTimeout(()=>document.getElementById("results")?.scrollIntoView({behavior:"smooth"}),5);}}><Bookmark size={16}/>Saved studies <span>{saved.length}</span></button></div>}</div>
 {view==="library"&&<section className="banner"><div className="banner-copy"><div className="kicker"><Layers3 size={14}/>Featured collection</div><h2>Mobility &amp; rehabilitation</h2><p>Evidence on movement, recovery, and independence after hip fracture.</p><button className="collection-btn" onClick={()=>filterTopic(feature)}><BookOpen size={15}/>Explore collection</button></div><img className="gait" src="./gait.svg" alt="Four phases of the human walking gait"/></section>}
 <div className="content-grid"><div className="primary-col">
 {err&&<p className="error" role="alert">The live workspace couldn’t sync. <button className="text-btn" onClick={()=>refresh().catch(()=>setErr(true))}>Retry</button></p>}
 {view==="library"?<Research key={lastPublished} studies={studies} saved={saved} toggle={toggle} open={setPaper} topic={topic} setTopic={setTopic} onlySaved={onlySaved} setOnlySaved={setOnlySaved}/>:view==="matching"?<Directory profile={profile} context={context} open={setModal} sentCount={data.sent.length}/>:<Board data={data} profile={profile} open={setModal}/>}
 </div><aside><section className="rail-block profile-block"><div className="rail-heading"><Settings2 size={17}/><h2>My workspace</h2></div><p>{profile.name?"Welcome, "+profile.name+".":"Set your roles and research interests to personalize your workspace."}</p>{profile.name&&<p className="profile-info">{profile.roles.join(" · ")}<br/>{profile.goal}</p>}<button className="profile-action" onClick={()=>setModal({kind:"profile"})}>{profile.name?<Settings2 size={15}/>:<Plus size={16}/>}{profile.name?"Edit preferences":"Set up profile"}</button></section>
 {view==="library"&&<section className="rail-block"><div className="rail-heading"><Compass size={17}/><h2>Browse topics</h2></div>{topics.map(t=><button className={"topic-row "+(topic===t?"selected":"")} key={t} onClick={()=>filterTopic(t)}>{t}<span>{studies.filter(s=>s.topic===t).length}</span></button>)}</section>}
 {view!=="asks"&&<section className="rail-block"><div className="rail-heading"><MessageSquareText size={17}/><h2>From the Ask Board</h2></div>{data.posts.slice(0,2).map(p=><button key={p.id} className="rail-post" onClick={()=>setModal({kind:"post",post:p})}><span className="kicker">{p.kind}</span><strong>{p.title}</strong></button>)}<button className="text-btn" onClick={()=>go("asks")}>View all requests</button></section>}
 {view==="asks"&&<section className="rail-block"><div className="rail-heading"><UsersRound size={17}/><h2>Partner spotlight</h2></div><p>{spotlight.name}</p><button className="text-btn" onClick={()=>setModal({kind:"partner",partner:spotlight})}>View partner profile</button></section>}
 </aside></div><footer><span className="wordmark small"><img src="./favicon.svg" alt=""/>Bridge</span><span>Research workspace</span></footer></main>
 {modal?.kind==="profile"&&<Onboarding profile={profile} finish={finish} close={()=>setModal(null)}/>}
 {modal&&modal.kind!=="profile"&&<NetworkDialog key={modal.kind+("post" in modal?modal.post.id:"partner" in modal?modal.partner.id:"")} modal={modal} profile={profile} context={context} data={data} open={setModal} close={()=>setModal(null)} write={write}/>}
 {submitting&&<SubmitResearch close={()=>setSubmitting(false)} published={onPublished}/>}
 {paper&&<StudyDialog paper={paper} saved={saved.includes(paper.id)} toggle={()=>toggle(paper.id)} close={()=>setPaper(null)} match={()=>{setContext(paper.title);go("matching");}}/>}
 {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}</>
}

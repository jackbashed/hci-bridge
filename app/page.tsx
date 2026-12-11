"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowLeft,LibraryBig,UsersRound,MessageSquareText,UserRound,ChevronDown,BookOpen,Layers3,Bookmark,Plus,Check,Settings2,Compass} from "lucide-react";
import Onboarding,{emptyProfile,type Profile} from "./components/onboarding";
import {Research,StudyDialog,type Paper,topics} from "./components/research";
import {Directory,Board,Discussion,NetworkDialog,discussionHref,prioritiesFor,type Modal,type Workspace} from "./components/network";
import {seededPosts,partners,goals} from "./data/network";
import { workspaceRequest } from "./workspace";
import { SubmitResearch } from "./components/submit-research";
import catalog from "./data/studies.json";

const pages=[{key:"library",name:"Research library",icon:LibraryBig},{key:"matching",name:"Matching",icon:UsersRound},{key:"asks",name:"Ask Board",icon:MessageSquareText}] as const;
type View=typeof pages[number]["key"];
type Route={view:View;discussionId?:string};
const headings={library:["Research library","Find studies that fit your practice across biomedical research."],matching:["Matching","Find people and organizations with the resources your project needs."],asks:["Ask Board","Share a specific research need or offer your team’s help."]};
const feature="Mobility & rehabilitation";
function currentRoute(): Route {
 const hash = location.hash;
 if(hash.startsWith("#asks/") && hash.length > "#asks/".length){
   const id = hash.slice("#asks/".length);
   try {return {view:"asks",discussionId:decodeURIComponent(id)};}
   catch {return {view:"asks",discussionId:id};}
 }
 return {view:pages.find(page=>"#"+page.key===hash)?.key??"library"};
}
function readLocal(key:string,fallback:unknown){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}}
export default function Home(){
 const [route,setRoute]=useState(currentRoute),[profile,setProfile]=useState<Profile>(emptyProfile),[saved,setSaved]=useState<string[]>([]),[topic,setTopic]=useState(""),[onlySaved,setOnlySaved]=useState(false);
 const [modal,setModal]=useState<Modal|null>(null),[paper,setPaper]=useState<Paper|null>(null),[context,setContext]=useState(""),[toast,setToast]=useState(""),[err,setErr]=useState(false);
 const [submitting,setSubmitting]=useState(false);
 const [lastPublished,setLastPublished]=useState("");
 const [submitted,setSubmitted]=useState<Paper[]>([]);
 const refreshVersion=useRef(0);
 const {view,discussionId}=route;
 const studies=[...catalog,...submitted];
 function onPublished(p:Paper){
   refreshVersion.current++;
   setSubmitted(previous=>[p,...previous.filter(item=>item.id!==p.id)]);
   setSubmitting(false);setLastPublished(p.id);setPaper(p);setOnlySaved(false);setTopic("");setToast("Paper published to the library");
 }
 const [data,setData]=useState<Workspace>({posts:seededPosts,replies:[],sent:[]});
 const [workspaceReady,setWorkspaceReady]=useState(false);
 const discussion=data.posts.find(post=>post.id===discussionId);
 const discussionPage=useRef<HTMLElement>(null);
 async function refresh(){const version=++refreshVersion.current;const res=await workspaceRequest({cache:"no-store"});if(!res.ok)throw Error();const next=await res.json() as Workspace & {papers?:Paper[]};if(version!==refreshVersion.current)return;setData(next);setSubmitted(next.papers??[]);setWorkspaceReady(true);setErr(false);}
 useEffect(()=>{const p=readLocal("bridge-profile-v1",emptyProfile);if(p&&Array.isArray(p.roles)){setProfile(p);setTopic(p.interest||"");}const ids=readLocal("bridge-saved-v1",[]);if(Array.isArray(ids))setSaved(ids);
 const hash=()=>{setSubmitting(false);setRoute(currentRoute());setModal(null);setPaper(null);setContext("");window.scrollTo(0,0);};window.addEventListener("hashchange",hash);
 const reload=()=>{refresh().catch(()=>setErr(true));};reload();window.addEventListener("focus",reload);return()=>{window.removeEventListener("hashchange",hash);window.removeEventListener("focus",reload);};},[]);
 useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(""),3500);return()=>clearTimeout(id);}},[toast]);
 const discussionTitle=discussion?.title;
 useEffect(()=>{
   if(!discussionId)return;
   discussionPage.current?.querySelector("h1")?.focus({preventScroll:true});
   if(!discussionTitle)return;
   const previous=document.title;
   document.title=`${discussionTitle} — Bridge Ask Board`;
   return ()=>{document.title=previous;};
 },[discussionId,discussionTitle]);
 function go(v:View, study=""){setPaper(null);setModal(null);setContext(study);setRoute({view:v});if(location.hash!=="#"+v)history.pushState(null,"","#"+v);window.scrollTo({top:0});}
 function toggle(id:string){const next=saved.includes(id)?saved.filter(s=>s!==id):[...saved,id];setSaved(next);localStorage.setItem("bridge-saved-v1",JSON.stringify(next));setToast(next.includes(id)?"Study saved to your library":"Study removed from saved");}
 function finish(p:Profile){localStorage.setItem("bridge-profile-v1",JSON.stringify(p));setProfile(p);setTopic(p.interest);setOnlySaved(false);go(p.goal===goals[0]?"library":p.goal===goals[2]?"matching":"asks");setToast("Profile preferences saved");}
 async function write(f:Record<string,string>){const res=await workspaceRequest({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(f)});if(!res.ok)throw Error();await refresh();if(f.op!=="contact")setToast(f.op==="post"?"Request posted":"Reply posted");}
 function filterTopic(t:string){setTopic(t);setOnlySaved(false);setTimeout(()=>document.getElementById("results")?.scrollIntoView({behavior:"smooth",block:"start"}),10);}
 const wanted=prioritiesFor(profile);const spotlight=partners.find(p=>wanted.includes(p.focus))||partners[0];
 const studyContact=paper?.demoContactPartnerId ? partners.find(partner=>partner.id===paper.demoContactPartnerId) : undefined;
 const syncError=<p className="error" role="alert">The live workspace couldn’t sync. <button className="text-btn" onClick={()=>refresh().catch(()=>setErr(true))}>Retry</button></p>;
 return <><a className="skip" href="#workspace" onClick={event=>{event.preventDefault();document.getElementById("workspace")?.focus();}}>Skip to workspace</a><header className="top"><div className="nav-inner"><a className="wordmark" href="#library" onClick={e=>{e.preventDefault();go("library");}}><img src="./favicon.svg" alt=""/>Bridge</a><nav aria-label="Workspace">{pages.map(({key,name,icon:Icon})=><a key={key} href={"#"+key} aria-current={view===key?(discussionId?"location":"page"):undefined} onClick={e=>{e.preventDefault();go(key);}} className={view===key?"active":""}><Icon size={17}/>{name}</a>)}</nav>
 <button className={profile.name?"profile-nav":"profile-nav profile-setup"} aria-haspopup="dialog" onClick={()=>setModal({kind:"profile"})}>
   {profile.name?<span className="avatar" aria-hidden="true">{profile.name.slice(0,1).toUpperCase()}</span>:<UserRound size={17} aria-hidden="true"/>}
   <span>{profile.name?"My profile":"Set up profile"}</span>
   {profile.name&&<ChevronDown size={14} aria-hidden="true"/>}
 </button></div></header>
 <main className="wrap" id="workspace" tabIndex={-1}>
 {discussionId&&<section className="discussion-page" ref={discussionPage}>
   <a className="text-btn discussion-back" href="#asks"><ArrowLeft size={16}/>Back to Ask Board</a>
   {err&&syncError}
   {discussion?<Discussion key={discussion.id} post={discussion} replies={data.replies} name={profile.name} write={write}/>:
     <header className="discussion-intro">
       <h1 tabIndex={-1}>{workspaceReady?"Discussion not found":"Ask Board discussion"}</h1>
       {workspaceReady?<p className="muted">Check the link or return to the Ask Board.</p>:!err&&<p className="muted" role="status">Loading discussion…</p>}
     </header>}
 </section>}
 <div hidden={!!discussionId}>
 <div className="page-intro"><div><h1>{headings[view][0]}</h1><p>{headings[view][1]}</p></div>{view==="library"&&<div className="library-actions"><button className="primary" onClick={()=>setSubmitting(true)}><Plus size={16}/>Submit research</button><button className="saved-short" onClick={()=>{setTopic("");setOnlySaved(true);setTimeout(()=>document.getElementById("results")?.scrollIntoView({behavior:"smooth"}),5);}}><Bookmark size={16}/>Saved studies <span>{saved.length}</span></button></div>}</div>
 {view==="library"&&<section className="featured-collection" aria-labelledby="collection-title"><div><div className="kicker"><Layers3 size={14}/>Featured collection</div><h2 id="collection-title">{feature}</h2></div><button onClick={()=>filterTopic(feature)}><BookOpen size={15}/>Explore collection</button></section>}
 <div className="content-grid"><div className="primary-col">
 {err&&syncError}
 {view==="library"?<Research key={lastPublished} studies={studies} saved={saved} toggle={toggle} open={setPaper} topic={topic} setTopic={setTopic} onlySaved={onlySaved} setOnlySaved={setOnlySaved}/>:view==="matching"?<Directory profile={profile} context={context} open={setModal} sentCount={data.sent.length}/>:<Board data={data} profile={profile} open={setModal}/>}
 </div><aside><section className="rail-block profile-block"><div className="rail-heading"><Settings2 size={17}/><h2>My profile</h2></div><p>{profile.name?"Welcome, "+profile.name+".":"Choose your roles, research interests, and starting goal."}</p>{profile.name&&<p className="profile-info">{profile.roles.join(" · ")}<br/>{profile.goal}</p>}<button className="profile-action" onClick={()=>setModal({kind:"profile"})}>{profile.name?<Settings2 size={15}/>:<Plus size={16}/>}{profile.name?"Edit preferences":"Set up profile"}</button></section>
 {view==="library"&&<section className="rail-block"><div className="rail-heading"><Compass size={17}/><h2>Browse topics</h2></div>{topics.map(t=><button className={"topic-row "+(topic===t?"selected":"")} key={t} onClick={()=>filterTopic(t)}>{t}<span>{studies.filter(s=>s.topic===t).length}</span></button>)}</section>}
 {view!=="asks"&&<section className="rail-block"><div className="rail-heading"><MessageSquareText size={17}/><h2>From the Ask Board</h2></div>{data.posts.slice(0,2).map(p=><a key={p.id} className="rail-post discussion-title-link" href={discussionHref(p.id)}><span className="kicker">{p.kind}</span><strong>{p.title}</strong></a>)}<button className="text-btn" onClick={()=>go("asks")}>View all requests</button></section>}
 {view==="asks"&&<section className="rail-block"><div className="rail-heading"><UsersRound size={17}/><h2>Partner spotlight</h2></div><p>{spotlight.name}</p><button className="text-btn" onClick={()=>setModal({kind:"partner",partner:spotlight})}>View partner profile</button></section>}
 </aside></div></div><footer><span className="wordmark small"><img src="./favicon.svg" alt=""/>Bridge</span><span>Research workspace</span></footer></main>
 {modal?.kind==="profile"&&<Onboarding profile={profile} finish={finish} close={()=>setModal(null)}/>}
 {modal&&modal.kind!=="profile"&&<NetworkDialog key={modal.kind+("partner" in modal?modal.partner.id:"")} modal={modal} profile={profile} data={data} close={()=>setModal(null)} write={write}/>}
 {submitting&&<SubmitResearch close={()=>setSubmitting(false)} published={onPublished}/>}
 {paper&&!modal&&<StudyDialog key={paper.id} paper={paper} saved={saved.includes(paper.id)} toggle={()=>toggle(paper.id)} close={()=>setPaper(null)} browseMatching={()=>go("matching",paper.title)} connect={studyContact?()=>setModal({kind:"partner",partner:studyContact,study:paper.title,studyContact:true}):undefined}/>}
 {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}
 </>
}

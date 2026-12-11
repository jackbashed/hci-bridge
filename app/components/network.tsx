"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {Building2,UserRound,MessageSquare,MapPin,Send,Plus,Mail} from "lucide-react";
import {partners,kinds,type BoardPost} from "../data/network";
import {Dialog,Select,SearchBox,Empty,fmt} from "./ui";
import type {Profile} from "./onboarding";
export type Partner=typeof partners[number];
export type Reply={id:string;parent:string;author:string;date:number;message:string};
export type Inquiry={id:string;partner:string;author:string;date:number;message:string};
export type Workspace={posts:BoardPost[];replies:Reply[];sent:Inquiry[]};
export type Modal={kind:"profile"}|{kind:"new"}|{kind:"partner";partner:Partner;study?:string;studyContact?:boolean}|{kind:"sent"};
export type Write=(payload:Record<string,string>)=>Promise<void>;
export const discussionHref = (id: string) => `#asks/${encodeURIComponent(id)}`;
const priorities:Record<string,string>={"Researcher or trainee":"Pilot site","Clinician or practitioner":"Pilot site","Study coordinator":"Recruitment","Health system or pilot site":"Pilot site","Patient, caregiver or advocate":"Community input","Community organization":"Community input","Startup or industry partner":"Funding","Funder or investor":"Funding","Tech transfer team":"Funding"};
export function prioritiesFor(profile:Profile){return profile.roles.map(r=>priorities[r]).filter(Boolean);}
export function Directory({profile,open,sentCount,context,tutorialPartnerId}:{profile:Profile;open:(m:Modal)=>void;sentCount:number;context:string;tutorialPartnerId?:string}) {
 const [q,setQ]=useState(""),[kind,setKind]=useState("");
 const wanted=prioritiesFor(profile);
 const list=partners.filter(p=>(!kind||p.focus===kind)&&Object.values(p).join(" ").toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>Number(wanted.includes(b.focus))-Number(wanted.includes(a.focus)));
 return <section><div className="section-head"><h2>Partner directory</h2><button onClick={()=>open({kind:"sent"})}><Mail size={16}/>Sent inquiries ({sentCount})</button></div>{context&&<p className="context">Exploring partners for <strong>{context}</strong></p>}
 <div className="tools"><SearchBox hint="Search by name, location, or capability" value={q} onChange={setQ}/><Select label="Partner capability" value={kind} onChange={setKind} options={kinds} placeholder="All capabilities"/></div><div className="list-meta">{list.length} partners{wanted.length>0?" · Ranked for your roles":""}</div>
 {list.map(p=><article className="network-row" key={p.id}><div className="entity-icon">{p.id==="jordan"?<UserRound/>:<Building2/>}</div><div><div className="eyeline">{p.type}</div><h3><button onClick={()=>open({kind:"partner",partner:p,study:context})}>{p.name}</button></h3><span className="location"><MapPin size={14}/>{p.location}</span><dl className="mini-facts" data-tutorial={p.id===tutorialPartnerId?"partner-fit":undefined}><div><dt>Can offer</dt><dd>{p.offer}</dd></div><div><dt>Still to confirm</dt><dd>{p.confirm}</dd></div></dl><button className="text-btn" onClick={()=>open({kind:"partner",partner:p,study:context})}>View partner</button></div></article>)}
 {!list.length&&<Empty><h3>No matching partners</h3><button onClick={()=>{setKind("");setQ("");}}>Clear filters</button></Empty>}</section>;
}
export function Board({data,open,profile}:{data:Workspace;open:(m:Modal)=>void;profile:Profile}) {
 const [q,setQ]=useState(""),[kind,setKind]=useState(""),[sort,setSort]=useState(profile.roles.length?"Relevant first":"Newest first"); const wanted=prioritiesFor(profile);
 const list=data.posts.filter(p=>(!kind||p.kind===kind)&&[p.title,p.author,p.offer,p.need].join(" ").toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>(sort==="Relevant first"?Number(wanted.includes(b.kind))-Number(wanted.includes(a.kind)):0)||b.date-a.date);
 return <section><div className="section-head"><h2>Open requests</h2><button className="primary" data-tutorial="post-request" onClick={()=>open({kind:"new"})}><Plus size={17}/>Post a request</button></div><div className="tools"><SearchBox hint="Search requests or teams" value={q} onChange={setQ}/><Select label="Request type" value={kind} onChange={setKind} options={kinds} placeholder="All needs"/></div><div className="list-meta"><span>{list.length} requests</span><Select label="Request order" value={sort} onChange={setSort} options={["Newest first","Relevant first"]}/></div>
 {list.map(post=>{
   const href=discussionHref(post.id);
   const count=data.replies.filter(reply=>reply.parent===post.id).length;
   return <article className="study-row" key={post.id}>
     <div className="eyeline"><span className="square amber"/>{post.kind}<i/><span className="submeta">{fmt(post.date)}</span></div>
     <h3><a className="discussion-title-link" href={href}>{post.title}</a></h3>
     <div className="citation">{post.author}</div><p>{post.need}</p>
     <a className="text-btn" href={href}><MessageSquare size={15}/>View discussion · {count} {count===1?"reply":"replies"}</a>
   </article>;
 })}
 {!list.length&&<Empty><h3>No requests found</h3><button onClick={()=>{setKind("");setQ("");}}>Clear filters</button></Empty>}</section>;
}
export function Discussion({post,replies,name,write}: {
  post: BoardPost;
  replies: Reply[];
  name: string;
  write: Write;
}) {
  const responses = replies.filter(reply => reply.parent === post.id).sort((a, b) => a.date - b.date);

  return <>
    <header className="discussion-intro">
      <p className="eyeline"><span className="square amber"/>{post.kind}<i/><span className="submeta">{fmt(post.date)}</span></p>
      <h1 tabIndex={-1}>{post.title}</h1>
      <p className="citation">Posted by {post.author}</p>
    </header>
    <div className="discussion-layout">
      <div className="discussion-body">
        <dl className="facts discussion-facts">
          <div><dt>Team needs</dt><dd>{post.need}</dd></div>
          <div><dt>Team provides</dt><dd>{post.offer}</dd></div>
        </dl>
        <section className="discussion-replies" aria-labelledby="discussion-replies">
          <h2 id="discussion-replies">Replies ({responses.length})</h2>
          {responses.length ? responses.map(reply => <article className="reply" key={reply.id}>
            <strong>{reply.author}</strong><small>{fmt(reply.date)}</small><p>{reply.message}</p>
          </article>) : <p className="muted">No replies yet.</p>}
        </section>
      </div>
      <section className="discussion-compose" aria-labelledby="discussion-compose">
        <h2 id="discussion-compose">Add a reply</h2>
        <BoardForm mode="reply" name={name} submit={async fields=>{
          await write({...fields,op:"reply",parent:post.id});
        }}/>
      </section>
    </div>
  </>;
}

function BoardForm({mode,name,submit}:{mode:"post"|"reply";name:string;submit:(fields:Record<string,string>)=>Promise<void>}){
 const [busy,setBusy]=useState(false),[err,setErr]=useState("");
 const attempt=useRef<{payload:string;id:string}|null>(null);
 async function handle(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return; const form=e.currentTarget;
  const fields=Object.fromEntries(Array.from(new FormData(form).entries()).map(([k,v])=>[k,String(v).trim()]));
  if(Object.values(fields).some(v=>!v)){setErr("Fill in each field before continuing.");return;}
  // The workspace may save the update before the confirmation arrives.
  const payload=JSON.stringify(fields);
  if(attempt.current?.payload!==payload)attempt.current={payload,id:crypto.randomUUID()};
  setBusy(true);setErr("");
  try {
    await submit({...fields,id:attempt.current.id});
    attempt.current=null;
    const message=form.elements.namedItem("message");
    if(message instanceof HTMLTextAreaElement)message.value="";
  } catch {
    setErr("Your update could not be confirmed. Try again.");
  } finally {
    setBusy(false);
  }
 }
 return <form onSubmit={handle}><label className="formlabel">Your name or team<input name="author" defaultValue={name} readOnly={busy} required maxLength={80} autoComplete="name"/></label>{mode==="post"?<>
 <label className="formlabel">Request title<input name="title" maxLength={140} required placeholder="e.g. Clinical site for a six-week pilot"/></label>
 <label className="formlabel">Type of help<select name="kind" required>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
 <label className="formlabel">What do you need?<textarea name="need" maxLength={1800} required rows={3}/></label>
 <label className="formlabel">What can your team provide?<textarea name="offer" maxLength={1800} required rows={3}/></label></>:<label className="formlabel">Your reply<textarea name="message" maxLength={1800} readOnly={busy} required rows={4} placeholder="Ask a question or share how you can help."/></label>}
 {err&&<p role="alert" className="error">{err}</p>}<div className="form-actions"><button disabled={busy} className="primary"><Send size={15}/>{busy?"Saving…":mode==="post"?"Publish request":"Post reply"}</button></div></form>;
}

function PartnerThread({partner,study,name,messages,write,previewMessage}: {
  partner: Partner;
  study?: string;
  name: string;
  messages: Inquiry[];
  write: Write;
  previewMessage?: string;
}) {
  const preview = previewMessage !== undefined;
  const [author, setAuthor] = useState(name);
  const [draft, setDraft] = useState(previewMessage ?? "");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const composer = useRef<HTMLTextAreaElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const attempt = useRef<{id:string; author:string; message:string} | null>(null);
  // The demo endpoint stores inquiry text, so include the study in the saved message.
  const subject = study ? `Re: ${study}\n\n` : "";
  const legacySubject = study ? `I’m exploring a project related to “${study}”.` : "";
  const threadMessages = study ? messages.filter(({message})=>message.startsWith(subject)||message.startsWith(legacySubject)) : messages;
  const messageLimit = 1800 - subject.length;

  useEffect(() => {
    if (preview) return;
    const frame = requestAnimationFrame(() => {
      const field = composer.current?.form?.elements.namedItem("author") ?? composer.current;
      if (field instanceof HTMLElement) field.focus();
    });
    return () => cancelAnimationFrame(frame);
    // Focus the first empty field only when the chat opens.
  }, [preview]);

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [threadMessages.length]);

  useEffect(() => {
    if (!status) return;
    composer.current?.focus({preventScroll:true});
    composer.current?.scrollIntoView({block:"nearest"});
  }, [status]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview || sending || !author.trim() || !draft.trim()) return;
    const trimmedAuthor = author.trim();
    const message = subject + draft.trim();
    // Reuse the same ID if a request succeeded before the connection dropped.
    if (attempt.current?.author !== trimmedAuthor || attempt.current?.message !== message) {
      attempt.current = {id: crypto.randomUUID(), author: trimmedAuthor, message};
    }
    setSending(true);
    setError("");
    setStatus("");
    try {
      await write({...attempt.current, op:"contact", partner:partner.id});
      attempt.current = null;
      setDraft("");
      setStatus("Demo message saved.");
    } catch {
      setError("Couldn’t confirm the message was saved. Try again.");
    } finally {
      setSending(false);
    }
  }

  return <section className="partner-thread" aria-labelledby="partner-thread-title">
    <h3 id="partner-thread-title">Message {partner.contact}</h3>
    {study&&<p className="thread-subject">Re: {study}</p>}
    <p className="muted">Demo conversation. Sent messages are saved here.</p>
    <div className="thread-history" role="log" aria-label="Sent messages" ref={history}>
      {!threadMessages.length&&<p className="muted thread-empty">Start the conversation with a question.</p>}
      {threadMessages.map(message=><article className="thread-message" key={message.id}>
        <small>{message.author} · {fmt(message.date)}</small>
        <p>{subject&&message.message.startsWith(subject)?message.message.slice(subject.length):message.message}</p>
      </article>)}
    </div>
    <form className="thread-form" onSubmit={send} inert={preview}>
      {!name&&!preview&&<label className="formlabel">Your name or team<input name="author" value={author}
        onChange={event=>setAuthor(event.target.value)} readOnly={sending} autoComplete="name" maxLength={80} required/></label>}
      <div className="thread-compose" data-tutorial={preview?"partner-message":undefined}>
        <label className="formlabel">Message<textarea ref={composer} value={draft}
          onChange={event=>setDraft(event.target.value)} rows={preview?3:2} maxLength={messageLimit}
          readOnly={sending} required placeholder="Write a message…"/></label>
        <button className="primary" type="submit" disabled={preview||sending||!draft.trim()||!author.trim()}>
          <Send size={15}/>{sending?"Sending…":"Send"}
        </button>
      </div>
      {error&&<p role="alert" className="error">{error}</p>}
      <p role="status" className="thread-status">{status}</p>
    </form>
  </section>;
}

export function NetworkDialog({modal,close,data,write,profile,previewMessage}:{modal:Exclude<Modal,{kind:"profile"}>;close:()=>void;data:Workspace;write:Write;profile:Profile;previewMessage?:string}){
 const [compose,setCompose]=useState(modal.kind==="partner"&&(!!modal.studyContact||previewMessage!==undefined));
 if(modal.kind==="new")return <Dialog title="Post a request" close={close}><div className="kicker">Ask Board</div><h2>Post a request</h2><BoardForm mode="post" name={profile.name} submit={async f=>{await write({...f,op:"post"});close();}}/></Dialog>;
 if(modal.kind==="sent")return <Dialog title="Sent inquiries" close={close}><div className="kicker">Matching</div><h2>Sent inquiries</h2><p className="muted">Inquiries in this demo workspace are recorded here.</p>{data.sent.length?data.sent.map(s=><article className="reply" key={s.id}><div className="eyeline">{fmt(s.date)}</div><h3>{partners.find(p=>p.id===s.partner)?.name}</h3><p>{s.message}</p><small>From {s.author}</small></article>):<Empty>Your sent inquiries will appear here after you contact a demo partner.</Empty>}</Dialog>;
 if(modal.kind==="partner"){
  const {partner, study, studyContact}=modal;
  const messages=previewMessage===undefined?data.sent.filter(message=>message.partner===partner.id).sort((a,b)=>a.date-b.date):[];
  return <Dialog title={partner.name} close={close}>
    <div className="kicker">{studyContact?"Study contact":partner.type} · Demo partner</div>
    <h2>{partner.name}</h2>
    <span className="location"><MapPin size={15}/>{partner.location}</span>
    {!compose&&<p className="lead-text">{partner.summary}</p>}
    <dl className={compose?"facts chat-facts":"facts"}>
      <div><dt>Can offer</dt><dd>{partner.offer}</dd></div>
      <div><dt>Still to confirm</dt><dd>{partner.confirm}</dd></div>
      {!compose&&<div><dt>Contact</dt><dd>{partner.contact} · {partner.role}</dd></div>}
    </dl>
    {compose?<PartnerThread partner={partner} study={study} name={profile.name} messages={messages} write={write} previewMessage={previewMessage}/>:
      <button className="primary" onClick={()=>setCompose(true)}><MessageSquare size={17}/>Message partner</button>}
  </Dialog>;
 }
}

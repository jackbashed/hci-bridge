"use client";
import {useEffect,useRef,useState} from "react";
import {Bookmark,Check,BookOpen,SlidersHorizontal,ExternalLink,Users} from "lucide-react";
import studies from "../data/studies.json";
import {Dialog,Select,SearchBox,Empty,fmt} from "./ui";
export type Paper=typeof studies[number] & {demoContactPartnerId?:string};
export const topics=["Mobility & rehabilitation","Falls prevention","Care delivery","Other research"];
export function Research({studies,saved,toggle,topic,setTopic,onlySaved,setOnlySaved,open}:{studies:Paper[];saved:string[];toggle:(id:string)=>void;topic:string;setTopic:(s:string)=>void;onlySaved:boolean;setOnlySaved:(s:boolean)=>void;open:(p:Paper)=>void}) {
 const [query,setQuery]=useState(""),[year,setYear]=useState(""),[population,setPopulation]=useState(""),[filters,setFilters]=useState(false),[sort,setSort]=useState("Newest first");
 const data=studies.filter(s=>(!onlySaved||saved.includes(s.id))&&(!topic||s.topic===topic)&&(!year||s.year===Number(year))&&(!population||s.population===population)&&[s.title,s.originalTitle,s.authors,s.citation,s.topic,s.summary,s.type].join(" ").toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==="Newest first"?b.date.localeCompare(a.date):a.date.localeCompare(b.date));
 const active=!!(topic||query||year||population);
 function clear(){setTopic("");setQuery("");setYear("");setPopulation("");}
 return <section className="feed" aria-label="Study results" id="results">
  <div className="feed-tabs"><button className={!onlySaved?"active":""} onClick={()=>setOnlySaved(false)}><BookOpen size={17}/>All studies</button><button className={onlySaved?"active":""} onClick={()=>setOnlySaved(true)}><Bookmark size={16}/>Saved <span className="count">{saved.length}</span></button></div>
  <div className="tools" data-tutorial="research-filters"><SearchBox value={query} onChange={setQuery} hint="Search studies, topics, or authors"/><button className={"filter-btn "+(filters||year||population||topic?"chosen":"")} aria-expanded={filters} aria-controls="study-filters" onClick={()=>setFilters(!filters)}><SlidersHorizontal size={16}/>Filter studies</button></div>
  <div className="filters" id="study-filters" hidden={!filters}><Select label="Topic" value={topic} onChange={setTopic} options={topics} placeholder="All topics"/><Select label="Publication year" value={year} onChange={setYear} options={Array.from(new Set(studies.map(s=>String(s.year))))} placeholder="All years"/><Select label="Patient population" value={population} onChange={setPopulation} options={Array.from(new Set(studies.map(s=>s.population).filter(Boolean))).sort()} placeholder="All populations"/></div>
  <div className="list-meta"><span>{data.length} {data.length===1?"study":"studies"}{topic?" · "+topic:""} {active&&<button className="text-btn" onClick={clear}>Clear filters</button>}</span><Select label="Sort studies" value={sort} onChange={setSort} options={["Newest first","Oldest first"]}/></div>
  {data.map(s=><article className="study-row" key={s.id}><div className="row-head"><div className="eyeline"><span className="square"/>{s.type}<i/> <span className="submeta">{fmt(s.date)}</span></div><button className={"icon-btn save "+(saved.includes(s.id)?"on":"")} aria-label={(saved.includes(s.id)?"Unsave ":"Save ")+s.title} aria-pressed={saved.includes(s.id)} onClick={()=>toggle(s.id)}><Bookmark size={18} fill={saved.includes(s.id)?"currentColor":"none"}/></button></div>
  <h3><button onClick={()=>open(s)}>{s.title}</button></h3><div className="citation">{s.authors} <i/> <em>{s.citation}</em></div><p>{s.summary}</p><button className="text-btn summary-link" onClick={()=>open(s)}>Read study brief</button></article>)}
  {!data.length&&<Empty><h3>{onlySaved&&!saved.length?"Your saved studies appear here":"No studies match this search"}</h3><p>{onlySaved&&!saved.length?"Use the bookmark beside a study to add it to your reading list.":"Try a broader search or clear the filters."}</p><button onClick={()=>{clear();if(!saved.length)setOnlySaved(false);}}>Browse studies</button></Empty>}
 </section>;
}
export function StudyDialog({paper,saved,toggle,close,connect,browseMatching}: {
  paper: Paper;
  saved: boolean;
  toggle: () => void;
  close: () => void;
  connect?: () => void;
  browseMatching: () => void;
}) {
  const [showOptions, setShowOptions] = useState(false);
  const contactOptions = useRef<HTMLElement>(null);
  const originalPaper = <a target="_blank" rel="noreferrer" className="text-btn" href={paper.url}>Open original paper <ExternalLink size={14}/></a>;

  useEffect(() => {
    if (showOptions) contactOptions.current?.scrollIntoView({block:"nearest"});
  }, [showOptions]);

  return <Dialog title={paper.title} close={close}>
    <div className="kicker">{paper.type} · {fmt(paper.date)}</div>
    <h2>{paper.title}</h2>
    <div className="citation">{paper.authors} · {paper.citation}</div>
    <p className="lead-text">{paper.summary}</p>
    {(paper.applies||paper.limits||paper.needs)&&<dl className="facts">
      {paper.applies&&<div><dt>Who was studied</dt><dd>{paper.applies}</dd></div>}
      {paper.limits&&<div data-tutorial="study-limits"><dt>Limitations</dt><dd>{paper.limits}</dd></div>}
      {paper.needs&&<div><dt>What you’d need</dt><dd>{paper.needs}</dd></div>}
    </dl>}
    <div className="source">
      <span className="kicker">Original paper</span>
      <p>{paper.originalTitle}</p>
      {!showOptions&&originalPaper}
    </div>
    <div className="form-actions">
      <button onClick={toggle}>{saved?<Check size={16}/>:<Bookmark size={16}/>} {saved?"Saved to library":"Save study"}</button>
      <button className="primary" data-tutorial="study-contact" aria-expanded={connect?undefined:showOptions}
        aria-controls={connect?undefined:"study-contact-options"}
        onClick={connect??(()=>setShowOptions(!showOptions))}>
        <Users size={16}/>Connect with Researcher
      </button>
    </div>
    {connect?<p className="study-contact-note muted">Demo study contact available</p>:
      <section className="study-contact-options" id="study-contact-options" ref={contactOptions} hidden={!showOptions} aria-label="Study contact options">
        <strong>No researcher contact listed on Bridge</strong>
        <div>{showOptions&&originalPaper}<button className="text-btn" onClick={browseMatching}>Browse matching</button></div>
      </section>}
  </Dialog>;
}

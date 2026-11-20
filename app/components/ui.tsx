"use client";
import {useEffect,useRef,type ReactNode} from "react";
import {ChevronDown,Search,X} from "lucide-react";

export function Select({label,value,onChange,options,placeholder}:{label:string;value:string;onChange:(v:string)=>void;options:string[];placeholder?:string}) {
  return <span className="select-wrap"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{placeholder&&<option value="">{placeholder}</option>}{options.map(o=><option key={o}>{o}</option>)}</select><ChevronDown size={14}/></span>;
}
export function SearchBox({value,onChange,hint}:{value:string;onChange:(v:string)=>void;hint:string}) {
  return <div className="search-box"><Search size={18}/><input type="search" aria-label={hint} placeholder={hint} value={value} onChange={e=>onChange(e.target.value)}/></div>;
}
export function Dialog({title,children,close}:{title:string;children:ReactNode;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;dialog?.showModal();const prev=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{dialog?.close(); document.body.style.overflow=prev;};},[]);
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===ref.current)close();}}><div className="dialog-inner"><div className="dialog-top"><span className="wordmark small"><img src="./favicon.svg" alt=""/>Bridge</span><button className="icon-btn" onClick={close} aria-label="Close dialog"><X size={20}/></button></div>{children}</div></dialog>;
}
export function Empty({children}:{children:ReactNode}) {return <div className="empty">{children}</div>;}
export function fmt(date:number|string) { return new Date(date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}); }

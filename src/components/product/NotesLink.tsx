"use client";
export function NotesLink({label}:{label:string}) {
  return <a className="link" href="#detailed-notes" onClick={()=>{const details=document.getElementById("detailed-notes");if(details instanceof HTMLDetailsElement)details.open=true;}}>{label} <span aria-hidden>↘</span></a>;
}

'use client';
import {useEffect,useId,useLayoutEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

/**
 * Searchable dropdown that progressively enhances a native <select> passed as its only child.
 * The native select stays in the DOM as the single source of truth: forms still submit it, React
 * `value`/`onChange` handlers still fire (the component sets its value and dispatches a real
 * `change` event), and without JavaScript the plain select is shown. Supports optgroups and
 * `multiple` (checkbox list). The list opens in the browser top layer (popover) so it is not
 * clipped by scrolling panels or modal dialogs.
 */
type Option={value:string;label:string;group?:string;disabled:boolean;selected:boolean};
const nativeValueSetter=()=>Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value')?.set;
const fold=(text:string)=>text.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();

export default function SearchSelect({children,className,searchPlaceholder='Type to search…'}:{children:ReactNode;className?:string;searchPlaceholder?:string}){
  const wrap=useRef<HTMLSpanElement>(null),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
  const id=useId(),[enhanced,setEnhanced]=useState(false),[open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0);
  const [options,setOptions]=useState<Option[]>([]),[multiple,setMultiple]=useState(false),[label,setLabel]=useState(''),[disabled,setDisabled]=useState(false);
  const select=()=>wrap.current?.querySelector('select')??null;

  const read=()=>{
    const el=select();if(!el)return;
    const next=[...el.options].map(o=>({value:o.value,label:o.label||o.text,group:o.parentElement instanceof HTMLOptGroupElement?o.parentElement.label:undefined,disabled:o.disabled,selected:o.selected}));
    setOptions(prev=>JSON.stringify(prev)===JSON.stringify(next)?prev:next);
    setMultiple(el.multiple);setDisabled(el.disabled);
    const own=el.getAttribute('aria-label')??(el.labels?.[0]?[...el.labels[0].childNodes].filter(n=>n.nodeType===Node.TEXT_NODE||(n instanceof HTMLElement&&!n.contains(el)&&!n.classList.contains('search-select'))).map(n=>n.textContent).join(' ').trim():'');
    setLabel(own||el.name||'Choose an option');
  };
  // Re-read after every render: the parent may change the select's value, options or disabled state.
  useLayoutEffect(read);
  useEffect(()=>{
    const el=select();if(!el)return;
    setEnhanced(true);
    const previousTab=el.tabIndex;el.tabIndex=-1; // the button is the focus target; the hidden select must not trap Tab
    const focusButton=()=>button.current?.focus();
    const onReset=()=>setTimeout(read,0);
    el.addEventListener('change',read);el.addEventListener('focus',focusButton);el.form?.addEventListener('reset',onReset);
    const observer=new MutationObserver(read);observer.observe(el,{childList:true,subtree:true,attributes:true});
    return ()=>{el.removeEventListener('change',read);el.removeEventListener('focus',focusButton);el.form?.removeEventListener('reset',onReset);observer.disconnect();el.tabIndex=previousTab;};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  const selected=options.filter(o=>o.selected);
  const summary=multiple?(selected.length?selected.length===1?selected[0].label:`${selected.length} selected`:'Any'):(selected[0]?.label??'');
  const visible=options.map((o,index)=>({...o,index})).filter(o=>!query||fold(o.label+' '+(o.group??'')).includes(fold(query)));

  const place=()=>{
    const b=button.current?.getBoundingClientRect(),p=panel.current;if(!b||!p)return;
    const width=Math.max(b.width,220),below=window.innerHeight-b.bottom,height=Math.min(320,Math.max(below,b.top)-12);
    p.style.width=`${Math.min(width,window.innerWidth-16)}px`;p.style.left=`${Math.max(8,Math.min(b.left,window.innerWidth-width-8))}px`;
    p.style.maxHeight=`${Math.max(160,height)}px`;
    if(below<240&&b.top>below){p.style.top='';p.style.bottom=`${window.innerHeight-b.top+4}px`;}else{p.style.bottom='';p.style.top=`${b.bottom+4}px`;}
  };
  useLayoutEffect(()=>{
    const p=panel.current;if(!p)return;
    if(open){try{p.showPopover?.();}catch{/* already shown */}place();input.current?.focus();
      const reposition=()=>place();window.addEventListener('resize',reposition);window.addEventListener('scroll',reposition,true);
      const outside=(event:PointerEvent)=>{if(!p.contains(event.target as Node)&&!button.current?.contains(event.target as Node))setOpen(false);};
      document.addEventListener('pointerdown',outside,true);
      return ()=>{window.removeEventListener('resize',reposition);window.removeEventListener('scroll',reposition,true);document.removeEventListener('pointerdown',outside,true);};
    }
    try{p.hidePopover?.();}catch{/* not shown */}
  },[open]);
  useEffect(()=>{if(open){setQuery('');const i=Math.max(0,options.findIndex(o=>o.selected));setActive(i);}},[open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{panel.current?.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'});},[active,open]);

  const choose=(value:string)=>{
    const el=select();if(!el)return;
    if(el.multiple){const o=[...el.options].find(o=>o.value===value);if(o)o.selected=!o.selected;}
    else nativeValueSetter()?.call(el,value);
    el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
    read();
    if(!el.multiple){setOpen(false);button.current?.focus();}
  };
  const move=(delta:number)=>{
    if(!visible.length)return;
    const at=Math.max(0,visible.findIndex(o=>o.index===active));
    for(let step=1;step<=visible.length;step++){const next=visible[(at+delta*step+visible.length*step)%visible.length];if(!next.disabled){setActive(next.index);return;}}
  };
  const onListKey=(event:KeyboardEvent)=>{
    if(event.key==='ArrowDown'){event.preventDefault();move(1);}
    else if(event.key==='ArrowUp'){event.preventDefault();move(-1);}
    else if(event.key==='Home'){event.preventDefault();const first=visible.find(o=>!o.disabled);if(first)setActive(first.index);}
    else if(event.key==='End'){event.preventDefault();const last=[...visible].reverse().find(o=>!o.disabled);if(last)setActive(last.index);}
    else if(event.key==='Enter'){event.preventDefault();const o=options[active];if(o&&!o.disabled&&visible.some(v=>v.index===active))choose(o.value);}
    else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);button.current?.focus();}
    else if(event.key==='Tab')setOpen(false);
  };
  // Typing on the closed button opens the list with that text as the search.
  const onButtonKey=(event:KeyboardEvent<HTMLButtonElement>)=>{
    if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();setOpen(true);}
    else if(event.key.length===1&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&event.key!==' '){event.preventDefault();setOpen(true);setTimeout(()=>{setQuery(event.key);},0);}
  };
  let lastGroup:string|undefined;
  return <span ref={wrap} className={`search-select${enhanced?' is-enhanced':''}${multiple?' is-multiple':''}${className?' '+className:''}`}>
    {children}
    {enhanced&&<>
      <button ref={button} type="button" className="search-select-button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} aria-label={`${label}: ${summary||'none selected'}`} onClick={()=>setOpen(o=>!o)} onKeyDown={onButtonKey}>
        <span className="search-select-value">{summary||' '}</span><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      <div ref={panel} className="search-select-panel" popover="manual" hidden={!open} onKeyDown={onListKey}>
        <input ref={input} type="search" className="search-select-input" value={query} placeholder={searchPlaceholder} aria-label={`Search ${label}`} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open&&visible.some(v=>v.index===active)?`${id}-o${active}`:undefined} aria-autocomplete="list" onChange={e=>{setQuery(e.target.value);const first=options.map((o,index)=>({...o,index})).find(o=>!o.disabled&&fold(o.label+' '+(o.group??'')).includes(fold(e.target.value)));if(first)setActive(first.index);}}/>
        <ul id={`${id}-list`} role="listbox" aria-label={label} aria-multiselectable={multiple||undefined}>
          {open&&visible.map(o=>{ // options are only rendered while the list is open (keeps closed dropdowns cheap)
            const header=o.group&&o.group!==lastGroup?<li role="presentation" className="search-select-group" key={'g'+o.index}>{o.group}</li>:null;lastGroup=o.group;
            return [header,<li key={o.index} id={`${id}-o${o.index}`} role="option" aria-selected={o.selected} aria-disabled={o.disabled||undefined} data-active={o.index===active} onPointerMove={()=>setActive(o.index)} onMouseDown={e=>e.preventDefault()} onClick={()=>!o.disabled&&choose(o.value)}>
              {multiple&&<span className="search-select-check" aria-hidden="true">{o.selected?'✓':''}</span>}<span>{o.label}</span>{!multiple&&o.selected&&<span className="search-select-tick" aria-hidden="true">✓</span>}
            </li>];
          })}
          {open&&!visible.length&&<li className="search-select-empty" role="presentation">No matches</li>}
        </ul>
        {multiple&&<div className="search-select-footer"><span>{selected.length} selected</span><button type="button" onClick={()=>{setOpen(false);button.current?.focus();}}>Done</button></div>}
      </div>
    </>}
  </span>;
}

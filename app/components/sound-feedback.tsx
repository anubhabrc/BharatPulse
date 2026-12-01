'use client';
import {createContext,useCallback,useContext,useEffect,useMemo,useSyncExternalStore,type ReactNode} from 'react';
import {createInteractionAudio,type InteractionSound} from '@/lib/interaction-audio';
import {soundPreference,type InteractionPolicy} from '@/domain/interaction-feedback';

const STORAGE_KEY='bengaluru-listed:click-sounds';
let preference:boolean|null=null;
const listeners=new Set<()=>void>();
function enabled(){
  if(preference===null){try{preference=soundPreference(window.localStorage.getItem(STORAGE_KEY));}catch{preference=true;}}
  return preference;
}
function savePreference(value:boolean){
  preference=value;
  try{window.localStorage.setItem(STORAGE_KEY,value?'on':'off');}catch{/* Keep the session choice if storage is unavailable. */}
  listeners.forEach(listener=>listener());
}
function subscribePreference(listener:()=>void){
  listeners.add(listener);
  const changed=(event:StorageEvent)=>{if(event.key===STORAGE_KEY||event.key===null){preference=event.key===null?true:soundPreference(event.newValue);listeners.forEach(update=>update());}};
  window.addEventListener('storage',changed);
  return()=>{listeners.delete(listener);window.removeEventListener('storage',changed);};
}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function subscribeMotion(listener:()=>void){const query=window.matchMedia('(prefers-reduced-motion: reduce)');query.addEventListener('change',listener);return()=>query.removeEventListener('change',listener);}
const audio=createInteractionAudio(()=>{
  const Context=window.AudioContext??(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!Context)throw new Error('Web Audio unavailable');
  return new Context();
},()=>performance.now());
const policy=(trusted:boolean,disabled=false):InteractionPolicy=>({enabled:enabled(),reducedMotion:reduced(),visible:document.visibilityState==='visible',trusted,disabled});
interface Settings {enabled:boolean;toggle:(trusted:boolean)=>void}
const SoundSettings=createContext<Settings|null>(null);

export default function SoundFeedback({children}:{children:ReactNode}){
  const isEnabled=useSyncExternalStore(subscribePreference,enabled,()=>true);
  const reduceMotion=useSyncExternalStore(subscribeMotion,reduced,()=>false);
  const play=useCallback((sound:InteractionSound,trusted:boolean,disabled=false)=>{
    audio.play(sound,policy(trusted,disabled),{},()=>enabled()&&!reduced()&&document.visibilityState==='visible');
  },[]);
  const toggle=useCallback((trusted:boolean)=>{const next=!enabled();savePreference(next);audio.stop();if(next)play('interaction.subtle',trusted);},[play]);
  useEffect(()=>{if(!isEnabled||reduceMotion)audio.stop();},[isEnabled,reduceMotion]);
  useEffect(()=>{
    const clicked=(event:MouseEvent)=>{
      if(!(event.target instanceof Element))return;
      const control=event.target.closest<HTMLElement>('button,a[href],summary,[role="button"],[data-sound]');
      if(!control||control.dataset.sound==='none'||control.closest('[inert],[hidden]'))return;
      const disabled=control.matches(':disabled,[aria-disabled="true"]');
      const requested=control.dataset.sound;
      const sound:InteractionSound=requested==='interaction.tap'||requested==='interaction.subtle'||requested==='interaction.toggle'||requested==='interaction.confirm'?requested:
        control.matches('a[href]')?'interaction.tap':control.matches('button[type="submit"]')?'interaction.confirm':control.matches('summary,[aria-pressed],[role="switch"]')?'interaction.toggle':'interaction.subtle';
      play(sound,event.isTrusted,disabled);
    };
    const hide=()=>{if(document.visibilityState!=='visible')audio.stop();};
    document.addEventListener('click',clicked,true);document.addEventListener('visibilitychange',hide);
    return()=>{document.removeEventListener('click',clicked,true);document.removeEventListener('visibilitychange',hide);audio.stop();};
  },[play]);
  const settings=useMemo(()=>({enabled:isEnabled,toggle}),[isEnabled,toggle]);
  return <SoundSettings.Provider value={settings}>{children}</SoundSettings.Provider>;
}

export function SoundToggle(){
  const settings=useContext(SoundSettings);
  if(!settings)throw new Error('SoundToggle requires SoundFeedback');
  return <button type="button" className="sound-toggle" data-sound="none" aria-label="Click sounds" aria-pressed={settings.enabled} title={settings.enabled?'Mute click sounds':'Enable click sounds'} onClick={event=>settings.toggle(event.isTrusted)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4Z"/>{settings.enabled?<><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/></>:<path d="m16 9 6 6m0-6-6 6"/>}</svg></button>;
}

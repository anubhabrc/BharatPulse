import test from 'node:test';
import assert from 'node:assert/strict';
import {canPlayInteraction,soundPreference,type InteractionPolicy} from '../src/domain/interaction-feedback';
import {createInteractionAudio} from '../src/lib/interaction-audio';
const allowed:InteractionPolicy={enabled:true,reducedMotion:false,visible:true,trusted:true,disabled:false};
function harness(suspended=false){
  const events:string[]=[],buffers:Float32Array[]=[],levels:{value:number}[]=[];
  const sources:{end:()=>void}[]=[];
  let constructCount=0,time=0,resolveResume=()=>{};
  const resumed=new Promise<void>(resolve=>{resolveResume=resolve;});
  const parameter=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
  function node(kind:string){return {connect(){},disconnect(){events.push(`disconnect:${kind}`);}};}
  function source(kind:string){let ended=()=>{};const item={...node(kind),buffer:null,type:'triangle',frequency:parameter(),addEventListener(_event:string,callback:()=>void){ended=callback;},start(){events.push(`start:${kind}`);},stop(when?:number){events.push(`stop:${kind}`);if(when===undefined)ended();},end(){ended();}};sources.push(item);return item;}
  const context={sampleRate:48000,currentTime:0,state:suspended?'suspended':'running',destination:{},
    resume:()=>resumed,
    createBuffer(_channels:number,length:number){const data=new Float32Array(length);buffers.push(data);return {getChannelData:()=>data};},
    createBufferSource:()=>source('noise'),createOscillator:()=>source('tone'),
    createBiquadFilter:()=>({...node('filter'),type:'bandpass',frequency:parameter(),Q:parameter()}),
    createGain:()=>{const gain=parameter();levels.push(gain);return {...node('gain'),gain};},
    createDynamicsCompressor:()=>({...node('compressor'),context,threshold:parameter(),knee:parameter(),ratio:parameter(),attack:parameter(),release:parameter()}),
  };
  const audio=createInteractionAudio(()=>{constructCount++;return context as unknown as AudioContext;},()=>time);
  return {audio,events,buffers,levels,sources,setTime:(value:number)=>{time=value;},constructed:()=>constructCount,resolveResume};
}
const settle=async()=>{await Promise.resolve();await Promise.resolve();};
test('feedback requires an enabled, visible, trusted action and suppresses rapid repeats',()=>{
  assert.ok(canPlayInteraction(allowed,200,0));
  for(const patch of [{enabled:false},{visible:false},{trusted:false},{disabled:true},{reducedMotion:true}])assert.ok(!canPlayInteraction({...allowed,...patch},200,0));
  assert.ok(!canPlayInteraction(allowed,50,0));
  assert.equal(soundPreference('off'),false);assert.equal(soundPreference(null),true);assert.equal(soundPreference('on'),true);
});
test('audio is lazy, short and bounded; a new deliberate action releases the previous sound',async()=>{
  const h=harness();
  h.audio.play('interaction.tap',{...allowed,enabled:false});
  assert.equal(h.constructed(),0);assert.equal(h.buffers.length,0);
  h.audio.play('interaction.tap',allowed);await settle();
  assert.equal(h.constructed(),1);assert.deepEqual(h.events.filter(e=>e.startsWith('start:')),['start:noise']);
  assert.ok(h.buffers[0].length<=240,'click remains under5ms at48kHz');
  assert.ok(h.buffers[0].every(value=>Math.abs(value)<=1));
  h.setTime(50);h.audio.play('interaction.tap',allowed);await settle();assert.equal(h.buffers.length,1);
  h.setTime(200);h.audio.play('interaction.toggle',allowed);await settle();
  assert.equal(h.constructed(),1);assert.ok(h.events.includes('stop:noise'));assert.ok(h.events.includes('disconnect:filter'));
  assert.ok(h.events.includes('start:tone'));assert.ok(h.levels.every(gain=>gain.value<=.65));
  h.audio.stop();assert.ok(h.events.includes('disconnect:tone'));
});
test('mute/hide during browser audio unlock drops pending playback rather than playing later',async()=>{
  const h=harness(true);h.audio.play('interaction.tap',allowed);h.audio.stop();h.resolveResume();await settle();
  assert.equal(h.buffers.length,0);assert.ok(!h.events.some(e=>e.startsWith('start:')));
  h.setTime(200);h.audio.play('interaction.tap',allowed,{},()=>false);await settle();assert.equal(h.buffers.length,0);
});
test('unsupported or rejected Web Audio never rejects the UI action',async()=>{
  const unavailable=createInteractionAudio(()=>{throw new Error('disabled');},()=>0);
  assert.doesNotThrow(()=>unavailable.play('interaction.tap',allowed));
  const rejected=createInteractionAudio(()=>({state:'suspended',resume:()=>Promise.reject(new Error('blocked'))}) as unknown as AudioContext,()=>0);
  assert.doesNotThrow(()=>rejected.play('interaction.tap',allowed));await settle();
});

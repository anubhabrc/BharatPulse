export interface InteractionPolicy {enabled:boolean;reducedMotion:boolean;visible:boolean;trusted:boolean;disabled:boolean}
// One short response per deliberate action; held/repeated map controls stay quiet.
export const SOUND_COOLDOWN_MS=120;
export function canPlayInteraction(policy:InteractionPolicy,now:number,lastPlayed:number){
  return policy.enabled&&!policy.reducedMotion&&policy.visible&&policy.trusted&&!policy.disabled&&now-lastPlayed>=SOUND_COOLDOWN_MS;
}
export function soundPreference(value:string|null){return value!=='off';}

export const TOUR_STEPS=[
  {id:'totals',title:'First, enter your slots',description:'Copy your total attended and assigned slots from the university portal. Include everything recorded up to today.'},
  {id:'current',title:'Know where you stand',description:'Your current attendance updates instantly: slots attended divided by slots assigned, multiplied by 100.'},
  {id:'leaves',title:'Plan your days off',description:'Choose Select Leaves, then tap the dates you will be absent. Red dates count as 8 missed slots. Sundays and university holidays are excluded.'},
  {id:'end',title:'Pick your end date',description:'Switch to Select End Date. Choose the final date for your forecast on the same calendar. The purple date is included in your prediction.'},
  {id:'prediction',title:'See your future attendance',description:'This is your projected percentage if you attend the remaining working days, except your selected leaves. Hover over a calendar date for a temporary what-if preview.'},
  {id:'save',title:'Keep your plan for next time',description:'Save your attendance plan to your account. Your totals, leave dates and end date will be waiting when you sign in again.'},
] as const;
export function tourStorageKey(accountId:string){return `slotwise-tour-v1-${accountId}`}
export type TourRect={left:number;top:number;right:number;bottom:number};
export function spotlightRect(rect:TourRect,width:number,height:number,pad=9):TourRect{
  return {left:Math.max(0,Math.min(width,Math.floor(rect.left-pad))),top:Math.max(0,Math.min(height,Math.floor(rect.top-pad))),right:Math.max(0,Math.min(width,Math.ceil(rect.right+pad))),bottom:Math.max(0,Math.min(height,Math.ceil(rect.bottom+pad)))};
}
export function tourCardPosition(rect:TourRect,viewport:{width:number;height:number},card:{width:number;height:number}){
  const gap=15,edge=12,topEdge=60,{width:w,height:h}=viewport;
  const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,Math.max(min,max)));
  const centerX=(rect.left+rect.right-card.width)/2,centerY=(rect.top+rect.bottom-card.height)/2;
  if(rect.right+gap+card.width<=w-edge)return {left:rect.right+gap,top:clamp(centerY,topEdge,h-card.height-edge)};
  if(rect.left-gap-card.width>=edge)return {left:rect.left-gap-card.width,top:clamp(centerY,topEdge,h-card.height-edge)};
  if(rect.bottom+gap+card.height<=h-edge)return {left:clamp(centerX,edge,w-card.width-edge),top:rect.bottom+gap};
  if(rect.top-gap-card.height>=topEdge)return {left:clamp(centerX,edge,w-card.width-edge),top:rect.top-gap-card.height};
  // Small screens: anchor toward the side with the most free vertical space.
  return {left:clamp(centerX,edge,w-card.width-edge),top:rect.top-topEdge>h-rect.bottom?topEdge:Math.max(topEdge,h-card.height-edge)};
}

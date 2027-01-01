export const TOUR_STEPS=[
  {id:'totals',title:'Start with your slots',description:'Enter the attended and assigned totals from your university portal.',accent:'violet'},
  {id:'current',title:'Your attendance, live',description:'Your current percentage updates as soon as you enter both totals.',accent:'mint'},
  {id:'leaves',title:'Taking a day off?',description:'Select Leaves, then tap your days off. Each leave counts as 8 missed slots; Sundays and holidays are skipped.',accent:'rose'},
  {id:'end',title:'Choose your horizon',description:'Select End Date, then pick the last day to include in your forecast.',accent:'purple'},
  {id:'prediction',title:'Peek into your future',description:'See your projected percentage. Hover over dates to preview changes before selecting.',accent:'blue'},
  {id:'save',title:'Save it, come back anytime',description:'Save your plan to your account so it is ready on your next login.',accent:'aqua'},
  {id:'calendar',title:'Your campus calendar',description:'Hover or tap the date in the header to see the calendar, holidays and campus events.',accent:'amber'},
] as const;
export type TourStepId=typeof TOUR_STEPS[number]['id'];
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

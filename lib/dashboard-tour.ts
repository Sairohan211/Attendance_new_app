export const TOUR_STEPS=[
  {id:'totals',title:'Start with your slots',description:'Enter attended and assigned slots from your university portal.',accent:'violet'},
  {id:'current',title:'Your attendance, live',description:'Your percentage updates when you enter both totals.',accent:'mint'},
  {id:'leaves',title:'Taking a day off?',description:'Tap days off in Select Leaves. Each leave misses 8 slots; Sundays and holidays are skipped.',accent:'rose'},
  {id:'end',title:'Choose your horizon',description:'Choose Select End Date and tap the last day of your forecast.',accent:'purple'},
  {id:'prediction',title:'Peek into your future',description:'Tap Calculate my attendance to jump to your forecast.',accent:'blue'},
  {id:'save',title:'Save it, come back anytime',description:'Save your plan to find it on your next login.',accent:'aqua'},
  {id:'calendar',title:'Your campus calendar',description:'Hover or tap the header calendar to see holidays and provisional exam dates.',accent:'amber'},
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

// Portrait phones and short landscape screens reserve a separate dock for
// the explanation. Scroll the actual target into the remaining region.
export function compactTour(viewport:{width:number;height:number}){
  return viewport.width<=790||viewport.height<=500;
}
export function compactTourMaxHeight(viewport:{width:number;height:number}){
  // A very narrow display needs slightly more room for wrapped text.
  return Math.floor(viewport.height*(viewport.width<=340&&viewport.height>=520?.55:.48));
}
export function mobileTourFocus(rect:TourRect,cardTop:number){
  const top=12,bottom=Math.max(top,cardTop-14);
  const targetHeight=rect.bottom-rect.top;
  const desiredTop=Math.max(top,top+(bottom-top-targetHeight)/2);
  return {scrollBy:rect.top-desiredTop,spotlightHeight:bottom};
}

// Older iOS WebKit needs an explicit boundary check in addition to CSS
// overscroll-behavior; swipes at an explanation's edge never scroll the page.
export function canScrollTourContent(scrollTop:number,clientHeight:number,scrollHeight:number,delta:number){
  if(scrollHeight<=clientHeight+1)return false;
  return delta>0?scrollTop+clientHeight<scrollHeight-1:delta<0?scrollTop>1:true;
}

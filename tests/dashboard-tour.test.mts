import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STEPS, canScrollTourContent, compactTour, compactTourMaxHeight, mobileTourFocus, spotlightRect, tourCardPosition, tourStorageKey } from '../lib/dashboard-tour.ts';

test('seven unique steps and per-account preference storage',()=>{
  assert.equal(TOUR_STEPS.length,7);
  assert.equal(new Set(TOUR_STEPS.map(s=>s.id)).size,7);
  assert.ok(TOUR_STEPS.some(s=>s.id==='calendar'));
  assert.notEqual(tourStorageKey('student-a'),tourStorageKey('student-b'));
});
test('spotlight is confined to the viewport with integer boundaries',()=>{
  assert.deepEqual(spotlightRect({top:-20.5,left:4.6,right:322.1,bottom:239.1},320,640),{top:0,left:0,right:320,bottom:249});
});
test('tour card chooses a clear space beside a desktop target',()=>{
  const card={width:340,height:240},viewport={width:1280,height:900};
  assert.deepEqual(tourCardPosition({top:300,left:70,right:650,bottom:440},viewport,card),{top:250,left:665});
});
test('mobile tooltip remains in viewport above or below target',()=>{
  const viewport={width:390,height:844},card={width:340,height:240};
  for(const rect of [{left:20,top:180,right:370,bottom:350},{left:20,top:520,right:370,bottom:710}]){
    const result=tourCardPosition(rect,viewport,card);
    assert.ok(result.left>=12&&result.left+card.width<=viewport.width-12);
    assert.ok(result.top>=60&&result.top+card.height<=viewport.height-12);
    assert.ok(result.top>=rect.bottom||result.top+card.height<=rect.top);
  }
});

test('compact tour reserves a separate viewport area for its dock',()=>{
  assert.equal(compactTour({width:390,height:660}),true);
  assert.equal(compactTour({width:844,height:390}),true);
  assert.equal(compactTour({width:1280,height:900}),false);
  for(const [width,height] of [[320,568],[360,640],[390,720],[430,932],[844,390]]){
    const dockTop=height-compactTourMaxHeight({width,height})-10;
    for(const targetHeight of [44,70,135,160]){
      const original={left:20,right:width-20,top:height*.5,bottom:height*.5+targetHeight};
      const {scrollBy,spotlightHeight}=mobileTourFocus(original,dockTop);
      const moved={...original,top:original.top-scrollBy,bottom:original.bottom-scrollBy};
      const spot=spotlightRect(moved,width,spotlightHeight,5);
      assert.ok(spot.bottom<=dockTop-14, 'spotlight and dock never intersect');
      assert.ok(spot.top>=0);
      if(targetHeight<=spotlightHeight-17)assert.ok(spot.bottom>=moved.bottom,'all of the target fits above the dock');
    }
  }
});


test('tour touch scrolling stays within the explanation, including rubber-band edges',()=>{
  assert.equal(canScrollTourContent(0,220,220,40),false);
  assert.equal(canScrollTourContent(0,160,260,-10),false);
  assert.equal(canScrollTourContent(0,160,260,40),true);
  assert.equal(canScrollTourContent(50,160,260,-10),true);
  assert.equal(canScrollTourContent(100,160,260,10),false);
  assert.equal(canScrollTourContent(100,160,260,-10),true);
  assert.equal(canScrollTourContent(-3,160,260,-10),false);
});

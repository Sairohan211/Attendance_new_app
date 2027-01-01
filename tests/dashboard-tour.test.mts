import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STEPS, spotlightRect, tourCardPosition, tourStorageKey } from '../lib/dashboard-tour.ts';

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

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateForecastPlan} from '../lib/forecast-plan.ts';
const plan={attended:'60',assigned:'80',asOf:'2027-01-01',end:'2027-01-07',leaves:['2027-01-04','2027-01-04']};
test('server validation normalizes dates and counts',()=>assert.deepEqual(validateForecastPlan(plan,'2027-01-01'),{...plan,leaves:['2027-01-04']}));
test('server rejects fabricated invalid totals, Sunday leaves, and future as-of dates',()=>{for(const p of [{...plan,attended:'81'},{...plan,leaves:['2027-01-03']},{...plan,asOf:'2027-01-02'},{...plan,end:'2026-12-31'},{...plan,leaves:['2026-12-31']},{...plan,end:'9999-01-01'}])assert.equal(validateForecastPlan(p,'2027-01-01'),null)});
test('newly listed holidays cannot be saved as leaves; exam-only dates can',()=>{
  const extended={...plan,end:'2027-01-25'};
  assert.equal(validateForecastPlan({...extended,leaves:['2027-01-09']},'2027-01-01'),null);
  assert.ok(validateForecastPlan({...extended,leaves:['2027-01-18']},'2027-01-01'));
});

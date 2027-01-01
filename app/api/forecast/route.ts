import { getAccount } from '../../../lib/supabase/account';
import { sameOriginMutation } from '../../../lib/request-origin';
import { validateForecastPlan, type ForecastPlan } from '../../../lib/forecast-plan';
import { getStudentCategory,isValidNiatId,isValidHallNumber } from '../../../lib/student-profile';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
type Row={attended_slots:number;assigned_slots:number;as_of:string;end_date:string;leave_dates:string[]};
const toPlan=(r:Row):ForecastPlan=>({attended:String(r.attended_slots),assigned:String(r.assigned_slots),asOf:r.as_of,end:r.end_date,leaves:r.leave_dates});
async function accountWithProfile(){
 const {account,supabase}=await getAccount();
 if(!account)return {account:null,supabase,complete:false};
 const {data,error}=await supabase.from('slotwise_student_profiles').select('niat_id,hall_number,level').eq('user_id',account.userId).maybeSingle();
 if(error)throw new Error('Profile lookup failed');
 const complete=!!data&&typeof data.niat_id==='string'&&typeof data.hall_number==='string'&&isValidNiatId(data.niat_id)&&isValidHallNumber(data.hall_number)&&getStudentCategory(data.niat_id)===data.level;
 return {account,supabase,complete};
}
export async function GET(){
 try{const {account,supabase,complete}=await accountWithProfile();if(!account)return reply({error:'Please sign in.'},401);if(!complete)return reply({error:'Complete your student profile first.'},403);
 const {data,error}=await supabase.from('slotwise_forecast_plans').select('attended_slots,assigned_slots,as_of,end_date,leave_dates').eq('user_id',account.userId).maybeSingle<Row>();
 if(error)throw error;return reply({plan:data?toPlan(data):null,tourCompleted:account.tourCompleted,tourAccountId:account.userId});
 }catch{console.error('Forecast load failed');return reply({error:'Unable to load your saved attendance plan. Please try again.'},503);}
}
export async function PUT(request:Request){
 if(!sameOriginMutation(request))return reply({error:'Forbidden.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 let body:unknown;try{body=await request.json()}catch{return reply({error:'Invalid request.'},400)}
 const plan=validateForecastPlan(body,today());if(!plan)return reply({error:'Enter valid attendance totals, leave dates and an end date.'},400);
 try{const {account,supabase,complete}=await accountWithProfile();if(!account)return reply({error:'Please sign in.'},401);if(!complete)return reply({error:'Complete your student profile first.'},403);
 const {data,error}=await supabase.from('slotwise_forecast_plans').upsert({user_id:account.userId,attended_slots:Number(plan.attended),assigned_slots:Number(plan.assigned),as_of:plan.asOf,end_date:plan.end,leave_dates:plan.leaves},{onConflict:'user_id'}).select('attended_slots,assigned_slots,as_of,end_date,leave_dates').single<Row>();
 if(error||!data)throw error||new Error('Save did not return a row');return reply({plan:toPlan(data)});
 }catch{console.error('Forecast save failed');return reply({error:'Your attendance plan could not be saved. Please try again.'},503);}
}
export async function DELETE(request:Request){
 if(!sameOriginMutation(request))return reply({error:'Forbidden.'},403);
 try{const {account,supabase,complete}=await accountWithProfile();if(!account)return reply({error:'Please sign in.'},401);if(!complete)return reply({error:'Complete your student profile first.'},403);
 const {error}=await supabase.from('slotwise_forecast_plans').delete().eq('user_id',account.userId);if(error)throw error;return reply({ok:true});
 }catch{console.error('Forecast reset failed');return reply({error:'Your plan could not be reset. Please try again.'},503);}
}

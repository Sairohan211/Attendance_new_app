import { getAccount } from '../../../lib/supabase/account';
import { sameOriginMutation } from '../../../lib/request-origin';

export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});

/** A non-security preference belonging only to the authenticated user. */
export async function POST(request:Request){
  if(!sameOriginMutation(request))return reply({error:'Forbidden.'},403);
  try{
    const {account,supabase}=await getAccount();
    if(!account)return reply({error:'Please sign in.'},401);
    if(!account.tourCompleted){
      const {error}=await supabase.auth.updateUser({data:{slotwise_tour_completed_v1:true}});
      if(error)throw error;
    }
    return reply({ok:true});
  }catch{
    console.error('Tour preference sync failed');
    return reply({error:'Could not sync tour preference.'},503);
  }
}

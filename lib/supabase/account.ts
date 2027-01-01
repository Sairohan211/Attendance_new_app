import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./server";

export type StudentAccount={userId:string;email:string;fullName:string|null;tourCompleted:boolean};
export async function getAccount(client?:SupabaseClient) {
  const supabase=client||await createSupabaseServerClient();
  // getUser verifies the session against the Auth server. Never trust client
  // input, headers, or getSession() as the authenticated identity.
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user||!user.email||!user.email_confirmed_at) return {supabase,account:null};
  const identity=user.identities?.find(i=>i.provider==="google");
  if(!identity) return {supabase,account:null};
  const metadata=identity.identity_data;
  const name=metadata?.full_name??metadata?.name;
  const clean=typeof name==="string"?name.trim():"";
  const account:StudentAccount={userId:user.id,email:user.email,fullName:clean.length>=2&&clean.length<=100?clean:null,tourCompleted:user.user_metadata?.slotwise_tour_completed_v1===true};
  return {supabase,account};
}

import { sameOriginMutation } from "../../../lib/request-origin";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
export const dynamic="force-dynamic";
export async function POST(request:Request) {
  const url=new URL(request.url);
  if(!sameOriginMutation(request)) return new Response("Forbidden",{status:403});
  try{const supabase=await createSupabaseServerClient();const {error}=await supabase.auth.signOut({scope:"local"});if(error)throw error}
  catch{return NextResponse.redirect(new URL("/?auth_error=signout",url.origin),303)}
  return NextResponse.redirect(new URL("/",url.origin),303);
}

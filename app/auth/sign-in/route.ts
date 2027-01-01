import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
  const url=new URL(request.url);
  try{
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.auth.signInWithOAuth({
      provider:"google",
      options:{
        redirectTo:new URL("/auth/callback",url.origin).href,
        scopes:"openid email profile",
        queryParams:{prompt:"select_account"},
        skipBrowserRedirect:true
      }
    });
    if(!error&&data.url) return NextResponse.redirect(data.url,302);
  }catch{/* Show generic error without exposing configuration or tokens. */}
  return NextResponse.redirect(new URL("/?auth_error=signin",url.origin),303);
}

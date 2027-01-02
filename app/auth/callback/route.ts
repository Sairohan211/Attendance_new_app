import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
  const url=new URL(request.url);
  const code=url.searchParams.get("code");
  if(code){
    try {
      const supabase=await createSupabaseServerClient();
      const {error}=await supabase.auth.exchangeCodeForSession(code);
      if(!error) return NextResponse.redirect(new URL("/?welcome=1",url.origin),303);
    }catch{/* Never leak OAuth details; use a generic retry screen. */}
  }
  return NextResponse.redirect(new URL("/?auth_error=callback",url.origin),303);
}

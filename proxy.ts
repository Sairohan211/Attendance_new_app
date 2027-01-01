import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "./lib/supabase/config";

export async function proxy(request:NextRequest) {
  const config=supabaseConfig();
  let response=NextResponse.next({request});
  if(!config) return response;
  const supabase=createServerClient(config.url,config.key,{
    cookies:{
      getAll(){return request.cookies.getAll()},
      setAll(cookiesToSet){
        cookiesToSet.forEach(({name,value})=>request.cookies.set(name,value));
        response=NextResponse.next({request});
        cookiesToSet.forEach(({name,value,options})=>response.cookies.set(name,value,options));
      }
    }
  });
  // Confirm/refresh a verified session; routes repeat authorization before data access.
  await supabase.auth.getClaims();
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export const config={matcher:["/","/api/:path*"]};

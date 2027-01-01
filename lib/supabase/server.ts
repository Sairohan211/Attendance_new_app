import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

export async function createSupabaseServerClient() {
  const config=supabaseConfig();
  if(!config) throw new Error("Supabase environment is not configured.");
  const cookieStore=await cookies();
  return createServerClient(config.url,config.key,{
    cookies:{
      getAll(){return cookieStore.getAll()},
      setAll(cookiesToSet){
        // Route handlers can write cookies. The proxy refreshes them before
        // server components, which are intentionally read-only.
        try {cookiesToSet.forEach(({name,value,options})=>cookieStore.set(name,value,options))}
        catch {/* already refreshed by proxy */}
      }
    }
  });
}

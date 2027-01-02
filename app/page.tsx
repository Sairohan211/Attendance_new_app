import AttendanceApp from "./attendance-app";
import { getAccount } from "../lib/supabase/account";
import { supabaseConfig } from "../lib/supabase/config";
export const dynamic="force-dynamic";
export default async function Home({searchParams}:{searchParams:Promise<{auth_error?:string;welcome?:string}>}) {
  const query=await searchParams;
  if(!supabaseConfig()) return <main style={{padding:32,maxWidth:560,margin:"auto"}}><h1>Slotwise is being configured.</h1><p>Set the Supabase URL and publishable key in the environment, then redeploy.</p></main>;
  const {account}=await getAccount();
  return <AttendanceApp user={account?{email:account.email,name:account.fullName||""}:null}
    signedIn={query.welcome==="1"&&!!account} signInUrl="/auth/sign-in" signOutUrl="/auth/sign-out"
    authError={query.auth_error?"Google sign-in could not complete. Please try again.":""}/>;
}

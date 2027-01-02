import type { SupabaseClient } from "@supabase/supabase-js";
import { sameOriginMutation } from "../../../lib/request-origin";
import { getAccount, type StudentAccount } from "../../../lib/supabase/account";
import { createAttendanceStore, type AttendanceStore } from "../../../db/attendance";
import { getStudentCategory, normalizeNiatId, isValidNiatId, isValidHallNumber } from "../../../lib/student-profile";

export const dynamic = "force-dynamic";
function reply(data: unknown, status = 200) { return Response.json(data, {status, headers:{"Cache-Control":"private, no-store"}}); }
function today() { return new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); }
function validDate(value: unknown): value is string {
  if(typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value+"T12:00:00Z");
  return !isNaN(date.getTime()) && date.toISOString().slice(0,10) === value && date.getUTCDay() !== 0 && value <= today();
}
async function loadAccount(store: AttendanceStore, user: StudentAccount, supabase: SupabaseClient) {
  const data=await store.load(user.userId);
  const profile=data.profile;
  // A missing personalization migration must not block normal account loading.
  let personalization=null;
  if(profile) {
    try {
      const {data:personal}=await supabase.from("slotwise_personalizations").select("nickname,birthday_month,birthday_day").eq("niat_id",profile.niatId).maybeSingle();
      if(personal)personalization={nickname:personal.nickname,birthdayMonth:personal.birthday_month,birthdayDay:personal.birthday_day};
    } catch { /* Optional account personalization. */ }
  }
  if(profile && (profile.email!==user.email || (user.fullName && profile.name!==user.fullName))) {
    await store.syncIdentity(user.userId,{email:user.email, fullName:user.fullName});
    return {...data,personalization,profile:{...profile,email:user.email,name:user.fullName||profile.name}};
  }
  return {...data,personalization};
}
export async function GET() {
  const {account:user,supabase}=await getAccount();
  if(!user) return reply({error:"Please sign in to access your attendance."},401);
  try {return reply(await loadAccount(createAttendanceStore(supabase),user,supabase));} catch(e) {console.error("Attendance load failed");return reply({error:"Unable to load your attendance. Please try again."},503);}
}
export async function PUT(request: Request) {
  if(!sameOriginMutation(request))return reply({error:"Forbidden."},403);
  const {account:user,supabase}=await getAccount();
  if(!user) return reply({error:"Please sign in to save your attendance."},401);
  if(!request.headers.get("content-type")?.includes("application/json")) return reply({error:"Invalid request."},415);
  let body;
  try {body=await request.json() as Record<string,unknown>;} catch {return reply({error:"Invalid request."},400);}
  if(!body || typeof body !== "object") return reply({error:"Invalid request."},400);
  try {
    const store=createAttendanceStore(supabase);
    if(body.action==="profile") {
      const name=user.fullName || (typeof body.name==="string"?body.name.trim():"");
      const niatId=typeof body.niatId==="string"?normalizeNiatId(body.niatId):"";
      const hallNumber=typeof body.hallNumber==="string"?body.hallNumber.trim():"";
      const level=getStudentCategory(niatId);
      if(name.length<2 || name.length>100 || !level || !isValidNiatId(niatId)) return reply({error:"Enter a valid name and NIAT ID in the format N25H01A0000 or N26H01A0000."},400);
      if(body.level!==undefined && body.level!==level) return reply({error:"Your student category must match your NIAT ID prefix."},400);
      if(!isValidHallNumber(hallNumber)) return reply({error:"Enter your hall number."},400);
      await store.saveProfile(user.userId,{name,email:user.email,niatId,hallNumber,level});
    } else {
      const profile=await store.hasProfile(user.userId);
      if(!profile) return reply({error:"Complete your student profile first."},400);
      if(body.action==="record") {
        const slots=body.slots;
        if(!validDate(body.date) || !Array.isArray(slots) || slots.length!==8 || !slots.every(s=>["P","A","N"].includes(s))) return reply({error:"Choose a Monday–Saturday date and mark all eight slots."},400);
        await store.saveRecord(user.userId,{date:body.date,slots});
      } else if(body.action==="delete") {
        if(!validDate(body.date)) return reply({error:"Invalid record date."},400);
        await store.deleteRecord(user.userId,body.date);
      } else if(body.action==="settings") {
        const {target,openingAssigned,openingAttended}=body;
        if(typeof target!=="number" || !Number.isInteger(target) || target<1 || target>100 || typeof openingAssigned!=="number" || typeof openingAttended!=="number" || !Number.isInteger(openingAssigned) || !Number.isInteger(openingAttended) || openingAssigned<0 || openingAssigned>100000 || openingAttended<0 || openingAttended>openingAssigned) return reply({error:"Enter valid totals and a target between 1 and 100."},400);
        await store.saveSettings(user.userId,{target,openingAssigned,openingAttended});
      } else return reply({error:"Unknown action."},400);
    }
    return reply(await loadAccount(store,user,supabase));
  } catch(e) {console.error("Attendance save failed");return reply({error:"Your changes could not be saved. Please try again."},503);}
}

import type { SupabaseClient } from "@supabase/supabase-js";

type Slot = "P" | "A" | "N";
type ProfileUpdate = { name: string; email: string; niatId: string; hallNumber: string; level: "Junior" | "Senior" };
type Preferences = { target: number; openingAssigned: number; openingAttended: number };
type AttendanceProfile = Omit<ProfileUpdate,"email" | "hallNumber"> & { email: string | null; hallNumber: string | null } & Preferences;
type AttendanceRecord = { date: string; slots: Slot[] };
type AttendanceData = { profile: AttendanceProfile | null; records: AttendanceRecord[] };
type PgProfile = { name: string; email: string; niat_id: string; hall_number: string | null; level: ProfileUpdate["level"]; target: number; opening_assigned: number; opening_attended: number };

export interface AttendanceStore {
  load(userId: string): Promise<AttendanceData>;
  hasProfile(userId: string): Promise<boolean>;
  syncIdentity(userId: string, identity: {email: string; fullName: string | null}): Promise<void>;
  saveProfile(userId: string, profile: ProfileUpdate): Promise<void>;
  saveRecord(userId: string, record: AttendanceRecord): Promise<void>;
  deleteRecord(userId: string, date: string): Promise<void>;
  saveSettings(userId: string, preferences: Preferences): Promise<void>;
}

export function createAttendanceStore(client: SupabaseClient): AttendanceStore {
  const profiles = () => client.from("slotwise_student_profiles");
  const records = () => client.from("slotwise_attendance_records");
  function check(error: {code?: string} | null) {
    // Never log database contents or access credentials.
    if (error) throw new Error("Supabase attendance operation failed" + (error.code ? " (" + error.code + ")" : ""));
  }
  return {
    async load(userId) {
      const result = await profiles().select("name,email,niat_id,hall_number,level,target,opening_assigned,opening_attended").eq("user_id", userId).maybeSingle<PgProfile>();
      check(result.error);
      // Paginate to avoid the project's default maximum number of rows.
      const all: AttendanceRecord[] = [];
      for (let start=0; ; start+=500) {
        const page = await records().select("date,slots").eq("user_id", userId).order("date", {ascending:false}).range(start,start+499).returns<AttendanceRecord[]>();
        check(page.error);
        all.push(...(page.data || []));
        if (!page.data || page.data.length<500) break;
      }
      const p=result.data;
      return {
        profile:p ? {name:p.name,email:p.email,niatId:p.niat_id,hallNumber:p.hall_number,level:p.level,target:p.target,openingAssigned:p.opening_assigned,openingAttended:p.opening_attended}:null,
        records:all
      };
    },
    async hasProfile(userId) {
      const result=await profiles().select("user_id").eq("user_id",userId).maybeSingle();
      check(result.error);
      return !!result.data;
    },
    async syncIdentity(userId,{email,fullName}) {
      const values=fullName ? {email,name:fullName} : {email};
      const result=await profiles().update(values).eq("user_id",userId);
      check(result.error);
    },
    async saveProfile(userId,{name,email,niatId,hallNumber,level}) {
      const values={name,email,niat_id:niatId,hall_number:hallNumber,level};
      // Update only identity fields, preserving existing attendance preferences.
      const updated=await profiles().update(values).eq("user_id",userId).select("user_id").maybeSingle();
      check(updated.error);
      if (!updated.data) {
        const inserted=await profiles().insert({user_id:userId,...values});
        if (inserted.error?.code==="23505") {
          const retry=await profiles().update(values).eq("user_id",userId);
          check(retry.error);
        } else check(inserted.error);
      }
    },
    async saveRecord(userId,{date,slots}) {
      const result=await records().upsert({user_id:userId,date,slots},{onConflict:"user_id,date"});
      check(result.error);
    },
    async deleteRecord(userId,date) {
      const result=await records().delete().eq("user_id",userId).eq("date",date);
      check(result.error);
    },
    async saveSettings(userId,{target,openingAssigned,openingAttended}) {
      const result=await profiles().update({target,opening_assigned:openingAssigned,opening_attended:openingAttended}).eq("user_id",userId);
      check(result.error);
    }
  };
}


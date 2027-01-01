export type StudentCategory = "Junior" | "Senior";

export function normalizeNiatId(value: string): string {
  return value.trim().toUpperCase();
}

// Only the first three characters identify the cohort. The rest of the ID
// belongs to the university; it is not interpreted as a hall number.
export function getStudentCategory(value: string): StudentCategory | null {
  const prefix = normalizeNiatId(value).slice(0, 3);
  return prefix === "N25" ? "Senior" : prefix === "N26" ? "Junior" : null;
}

export function isValidNiatId(value: string): boolean {
  const id = normalizeNiatId(value);
  return id.length > 3 && id.length <= 64 && /^[A-Z0-9]+$/.test(id) && getStudentCategory(id) !== null;
}

export function isValidHallNumber(value: string): boolean {
  const hall = value.trim();
  return hall.length >= 1 && hall.length <= 40;
}

// Only the current authenticated student's matching personalization is delivered.
// The public application never contains the private NIAT ID mapping.
export type StudentPersonalization={nickname:string;birthdayMonth:number;birthdayDay:number};
export function isPersonalBirthday(date:string,personalization:StudentPersonalization|null|undefined){
  if(!personalization||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  return Number(date.slice(5,7))===personalization.birthdayMonth&&Number(date.slice(8,10))===personalization.birthdayDay;
}

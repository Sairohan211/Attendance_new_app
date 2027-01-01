"use client";
import { Check, GraduationCap, BookOpen } from "lucide-react";
import { getStudentCategory } from "../lib/student-profile";

export function GlassCategory({niatId}:{niatId:string}) {
  const category=getStudentCategory(niatId);
  return (
    <fieldset className="category-field">
      <legend>Student category</legend>
      <div className="category-glass" data-category={category?.toLowerCase()||"none"} aria-label="Category automatically determined by NIAT ID">
        <div className="category-ambient" aria-hidden="true" />
        <div className="category-glider" aria-hidden="true">
          <span className="category-specular" />
          {category && <span key={category} className="category-shimmer" />}
        </div>
        {([{category:"Junior",prefix:"N26",Icon:BookOpen},{category:"Senior",prefix:"N25",Icon:GraduationCap}] as const).map(({category:option,prefix,Icon})=>(
          <div key={option} className={"category-option "+(category===option?"is-selected":"")}>
            <span className="category-mark" aria-hidden="true"><Icon size={24} strokeWidth={1.8}/></span>
            <div className="category-text"><strong>{option}</strong><span>{prefix}</span></div>
            <span className="category-check" aria-hidden="true"><Check size={14} strokeWidth={2.8}/></span>
          </div>
        ))}
      </div>
      <p className={"category-feedback "+(category?"has-category":"")} aria-live="polite">
        {category ? <><Check size={15}/>{category} automatically selected</> : "Enter an NIAT ID starting with N25 or N26."}
      </p>
    </fieldset>
  )
}

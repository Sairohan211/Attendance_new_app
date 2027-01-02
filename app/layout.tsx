import type { Metadata } from "next";
import "./globals.css";
import "./forecast-base.css";
import "./forecast-glass.css";
import "./dashboard-interactions.css";
import "./campus-experience.css";
import { TouchFeedback } from "../components/interaction-feedback";
export const metadata: Metadata = {
  title: "Slotwise — Student Attendance",
  description: "Your university attendance, one slot at a time.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({children}: {children:React.ReactNode}) {
  return <html lang="en"><body><TouchFeedback/>{children}</body></html>;
}

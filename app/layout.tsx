import type { Metadata } from "next";
import "./globals.css";
import "./forecast-base.css";
import "./forecast-glass.css";
import "./dashboard-interactions.css";
export const metadata: Metadata = {
  title: "Slotwise — Student Attendance",
  description: "Your university attendance, one slot at a time.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({children}: {children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}

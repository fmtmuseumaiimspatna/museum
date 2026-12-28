import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "FMT Museum | AIIMS Patna",
  description: "Digital museum catalogue of the Department of Forensic Medicine & Toxicology, AIIMS Patna.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

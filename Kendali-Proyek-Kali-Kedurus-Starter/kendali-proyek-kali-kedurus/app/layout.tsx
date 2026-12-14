import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kendali Proyek Kali Kedurus",
  description: "Sistem Monitoring dan Pengendalian Proyek",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Monitoring NUFReP",
  description: "Sistem Monitoring Pelaksanaan Proyek - Pengendali Banjir Kali Kedurus Di Kota Surabaya",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-[#F4F6F9] text-slate-800 antialiased">{children}</body>
    </html>
  );
}

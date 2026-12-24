import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Antrian Layanan Pelanggan Online",
  description:
    "Aplikasi pengambilan dan pemanggilan nomor antrian loket layanan secara teratur dan terpantau.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 text-white selection:bg-sky-500/30">
        {children}
      </body>
    </html>
  );
}

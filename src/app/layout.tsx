import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huddle — 好好聊聊",
  description: "一個讓對話自然發生的地方。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant"><body>{children}</body></html>;
}

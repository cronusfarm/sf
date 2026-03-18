import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartFarm",
  description: "스마트팜 대시보드",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html lang="ko">
      <body className="font-sans">{children}</body>
    </html>
  );
}

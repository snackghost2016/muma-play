import "@/styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MUMA Play - 음악 감상 소셜 플랫폼",
  description: "무마 창작곡과 유명곡을 듣고 소통하는 음악 플랫폼",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="font-sans">{children}</body>
    </html>
  );
}

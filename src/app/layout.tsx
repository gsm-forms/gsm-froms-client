import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "GSM Forms",
  description: "광주소프트웨어마이스터고등학교 전용 폼 및 설문조사 서비스",
};

/** 아이폰 홈 막대 영역까지 화면을 쓰고, 아래 고정 막대는 safe-area 만큼 띄운다 */
export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

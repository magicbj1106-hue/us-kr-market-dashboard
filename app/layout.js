import "./globals.css";

export const metadata = {
  title: "US / KR Market // 실시간 대시보드",
  description: "미국 주식·지수·환율 실시간 대시보드 (무료·무키 공개 API)",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

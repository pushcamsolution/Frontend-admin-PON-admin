import "./globals.css";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pot of Names",
  description: "Spin the wheel to randomly select names",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>{children}</body>
    </html>
  );
}

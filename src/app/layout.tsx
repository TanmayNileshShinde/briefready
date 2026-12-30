import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady: agree the scope before you build",
  description: "Turn a vague client message into a scope your client can approve.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header><a href="/">BriefReady</a></header>
        {children}
      </body>
    </html>
  );
}

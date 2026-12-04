import type { Metadata, Viewport } from "next";
import ContextFile from "@/lib/ContextFile";
import "./globals.css";

export const metadata: Metadata = {
  title: "ServeNext",
  description: "Smart waiting. Better serving.",
};

export const viewport: Viewport = {
  themeColor: "#064E3B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'document.documentElement.dataset.theme=localStorage.getItem("servenext-theme")==="dark"?"dark":"light";',
          }}
        />
      </head>
      <body className="min-h-full">
        <ContextFile>{children}</ContextFile>
      </body>
    </html>
  );
}


import type { Metadata, Viewport } from "next";
import ContextFile from "@/lib/ContextFile";
import ScrollSmoother from "@/lib/ScrollSmooy";
import "./globals.css";

export const metadata: Metadata = {
  title: "HouseHub",
  description: "Your home, thoughtfully connected.",
  icons: {
    icon: "/househub_logo.png",
    apple: "/househub_logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const hasSupabaseConfiguration = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="flex min-h-full flex-col">
        {hasSupabaseConfiguration ? (
          <ContextFile>{children}</ContextFile>
        ) : (
          <main className="flex min-h-dvh w-full items-center justify-center bg-[#05070D] px-4 py-10 text-white">
            <section
              role="alert"
              className="w-full max-w-xl rounded-3xl border border-amber-400/20 bg-[#0B1424] p-6 shadow-2xl sm:p-8"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
                Deployment configuration required
              </p>
              <h1 className="mt-3 text-xl font-bold">
                Supabase configuration is missing
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Add both variables below in Vercel under Project Settings,
                Environment Variables, then redeploy:
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-200">
                <li>
                  <code className="rounded bg-black/30 px-2 py-1 text-blue-200">
                    NEXT_PUBLIC_SUPABASE_URL
                  </code>
                </li>
                <li>
                  <code className="rounded bg-black/30 px-2 py-1 text-blue-200">
                    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
                  </code>
                </li>
              </ul>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                Use the publishable key here, never a service-role key.
              </p>
            </section>
          </main>
        )}
      </body>
    </html>
  );
}


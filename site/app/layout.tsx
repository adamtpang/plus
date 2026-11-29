import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description =
  "An unofficial open-source CLI for Surplus Intelligence. Run Claude Code, Codex and other tools on Surplus. plus ask prints a receipt for each answer, and plus logs shows what every request cost against list price.";

export const metadata: Metadata = {
  metadataBase: new URL("https://pluscli.vercel.app"),
  title: "plus: run your coding agent on Surplus, see what it cost",
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "plus: run your agent on Surplus, see what it cost",
    description: "An unofficial open-source CLI for Surplus Intelligence. One install command. MIT licence.",
    type: "website",
    url: "/",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#120c0b" },
  ],
};

// Pick the theme before the first paint: a saved choice, otherwise the system's.
const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}`;

// Visit counts for the page only, shared with the rest of the fleet. The CLI sends nothing.
const posthog = `(function(){if(window.__posthogFleet)return;window.__posthogFleet=1;var s=document.createElement('script');s.async=true;s.src='https://us-assets.i.posthog.com/static/array.js';s.onload=function(){if(!window.posthog||!window.posthog.init)return;window.posthog.init('phc_FCpCP9mIsb9IcxpX0Qqi6FmJ48sVvscAYIrZmtRHIq4',{api_host:'https://us.i.posthog.com',person_profiles:'identified_only',capture_pageview:'history_change',capture_pageleave:true,autocapture:false,disable_session_recording:true,disable_surveys:true,loaded:function(p){p.register({site:location.hostname})}});};document.head.appendChild(s);})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh font-sans">
        {children}
        <Script id="posthog-fleet" strategy="afterInteractive" data-posthog-fleet>
          {posthog}
        </Script>
      </body>
    </html>
  );
}

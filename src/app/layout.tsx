import type { Metadata } from "next";
import "@/styles/global.css";

export const metadata: Metadata = {
  title: "cigrate",
  description: "Track your smoking journey and quit progress.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%231A1A2E'/><rect x='10' y='55' width='60' height='16' rx='4' fill='%23E94560'/><line x1='78' y1='60' x2='78' y2='67' stroke='%23F5A623' stroke-width='4' stroke-linecap='round'/></svg>",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,300;1,9..40,400&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#1A1A2E" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="font-sans antialiased bg-[#1A1A2E] text-[#EAEAEA] min-h-screen">
        {children}
      </body>
    </html>
  );
}
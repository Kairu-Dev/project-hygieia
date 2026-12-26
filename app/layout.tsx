import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { AutoLogoutWrapper } from "@/components/Auto-Logout-Wrapper";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Project Hygieia",
    template: "%s | Project Hygieia",
  },
  description:
    "Integrated Hospital Management System for clinical operations, appointments, medical records, and patient billing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={cn(ibmPlexSans.variable, ibmPlexMono.variable)}
      >
        <body
          suppressHydrationWarning
          className="min-h-screen bg-background font-sans text-foreground antialiased"
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
          >
            <AutoLogoutWrapper>{children}</AutoLogoutWrapper>
            <Toaster
              richColors
              position="bottom-right"
              visibleToasts={2}
              duration={3000}
            />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

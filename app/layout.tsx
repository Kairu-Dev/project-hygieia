import type { Metadata } from "next";
import { Instrument_Sans, Mulish, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { AutoLogoutWrapper } from "@/components/Auto-Logout-Wrapper";

const mulish = Mulish({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
        className={cn(mulish.variable, instrumentSans.variable, splineSansMono.variable)}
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

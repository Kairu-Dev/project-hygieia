import React from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ModeToggle } from "@/components/mode-toggle";

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="fixed right-4 top-4 z-50">
        <ModeToggle />
      </div>
      {children}
      <SpeedInsights />
    </div>
  );
};

export default AuthLayout;

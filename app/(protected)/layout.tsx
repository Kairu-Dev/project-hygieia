import React from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AppShell } from "@/components/shell/app-shell";
import { getRole } from "@/utils/roles";

const ProtectedLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const role = await getRole();

  return (
    <AppShell role={role}>
      {children}
      <SpeedInsights />
    </AppShell>
  );
};

export default ProtectedLayout;

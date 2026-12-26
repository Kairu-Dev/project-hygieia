import React from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AppShell } from "@/components/shell/app-shell";
import { getRole } from "@/utils/roles";

const ProtectedLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const role = await getRole();

  return (
    <AppShell role={role}>
      {children}
      <SpeedInsights />
    </AppShell>
  );
};

export default ProtectedLayout;

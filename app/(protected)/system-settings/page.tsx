import { ServiceSettings } from "@/components/settings/services-settings";
import { KeywordManagement } from "@/components/keyword-management";
import {
  BentoPanel,
  EmptyState,
  PageHeader,
  WorkspaceTabs,
} from "@/components/primitives";
import { SearchParamsProps } from "@/types";
import { checkRole } from "@/utils/roles";
import { ShieldAlert, Database, Tags } from "lucide-react";

const SystemSettingPage = async (props: SearchParamsProps) => {
  const searchParams = await props.searchParams;
  const cat = (searchParams?.cat || "services") as string;

  const isAdmin = await checkRole("ADMIN");
  const isDoctor = await checkRole("DOCTOR");

  const allCategories = [
    {
      id: "services",
      label: "Services",
      description: "Manage system services",
      allowedRoles: ["ADMIN"],
      icon: <Database className="size-4" />,
    },
    {
      id: "keywords",
      label: "Keywords",
      description: "Manage symptom keywords",
      allowedRoles: ["ADMIN", "DOCTOR"],
      icon: <Tags className="size-4" />,
    },
  ];

  const categories = allCategories.filter((category) => {
    if (category.allowedRoles.includes("ADMIN") && isAdmin) return true;
    if (category.allowedRoles.includes("DOCTOR") && isDoctor) return true;
    return false;
  });

  if (categories.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <BentoPanel>
          <EmptyState
            icon={<ShieldAlert className="size-6 text-status-danger-foreground" />}
            title="Access Denied"
            description="You don't have permission to access system settings."
          />
        </BentoPanel>
      </div>
    );
  }

  const currentCategory = categories.find((c) => c.id === cat);
  const effectiveCat = currentCategory ? cat : categories[0].id;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        subtitle="Configure clinical service catalogs, PHP pricing, and triage symptom keyword rules."
      />

      <WorkspaceTabs
        ariaLabel="System settings categories"
        activeTab={effectiveCat}
        tabs={categories.map((category) => ({
          id: category.id,
          label: category.label,
          href: `?cat=${category.id}`,
          icon: category.icon,
        }))}
      />

      <BentoPanel>
        {effectiveCat === "services" && isAdmin && <ServiceSettings />}

        {effectiveCat === "keywords" && (isDoctor || isAdmin) && (
          <KeywordManagement />
        )}

        {effectiveCat === "services" && !isAdmin && (
          <EmptyState
            icon={<ShieldAlert className="size-6" />}
            title="Access Restricted"
            description="Only administrators can access service settings."
          />
        )}

        {effectiveCat === "keywords" && !isDoctor && !isAdmin && (
          <EmptyState
            icon={<ShieldAlert className="size-6" />}
            title="Access Restricted"
            description="Only doctors and administrators can access keyword management."
          />
        )}
      </BentoPanel>
    </div>
  );
};

export default SystemSettingPage;

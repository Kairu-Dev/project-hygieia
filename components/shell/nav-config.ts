import {
  Activity,
  BrainCircuit,
  CalendarClock,
  FileText,
  LayoutDashboard,
  type LucideIcon,
  Receipt,
  Send,
  Settings,
  Stethoscope,
  User,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";

export type SubordinateModule =
  | "TRIAGE"
  | "ASCLEPIUS"
  | "HERMES"
  | "THEIA"
  | "ATHENA"
  | "AEGIS";

export interface NavItem {
  name: string;
  href: string;
  module: SubordinateModule;
  access: readonly string[];
  icon: LucideIcon;
  mobilePrimary?: boolean;
}

export interface NavGroup {
  module: SubordinateModule;
  label: string;
  subtitle: string;
  items: NavItem[];
}

export interface ResolvedBreadcrumb {
  module: SubordinateModule;
  title: string;
  trail: [string, SubordinateModule, string];
}

const ACCESS_LEVELS_ALL = [
  "admin",
  "doctor",
  "nurse",
  "lab_technician",
  "cashier",
  "physical_therapist",
  "patient",
] as const;

const RAW_NAV_GROUPS: readonly NavGroup[] = [
  {
    module: "TRIAGE",
    label: "TRIAGE",
    subtitle: "Queue & Visits",
    items: [
      {
        name: "Dashboard",
        href: "/",
        module: "TRIAGE",
        access: ACCESS_LEVELS_ALL,
        icon: LayoutDashboard,
        mobilePrimary: true,
      },
      {
        name: "Appointments",
        href: "/record/appointments",
        module: "TRIAGE",
        access: [
          "admin",
          "doctor",
          "nurse",
          "lab_technician",
          "cashier",
          "patient",
        ],
        icon: CalendarClock,
        mobilePrimary: true,
      },
    ],
  },
  {
    module: "ASCLEPIUS",
    label: "ASCLEPIUS",
    subtitle: "Clinical & EHR",
    items: [
      {
        name: "Patients",
        href: "/record/patients",
        module: "ASCLEPIUS",
        access: ["admin", "doctor", "nurse"],
        icon: UsersRound,
        mobilePrimary: true,
      },
      {
        name: "Medical Records",
        href: "/record/medical-records",
        module: "ASCLEPIUS",
        access: ["admin", "doctor", "nurse", "lab_technician"],
        icon: Activity,
        mobilePrimary: true,
      },
      {
        name: "Profile",
        href: "/patient/self",
        module: "ASCLEPIUS",
        access: ["patient"],
        icon: User,
        mobilePrimary: true,
      },
      {
        name: "Records",
        href: "/patient/self?category=medical-history",
        module: "ASCLEPIUS",
        access: ["patient"],
        icon: FileText,
      },
    ],
  },
  {
    module: "HERMES",
    label: "HERMES",
    subtitle: "Referrals",
    items: [
      {
        name: "Referrals",
        href: "/doctor/referral-management",
        module: "HERMES",
        access: ["doctor"],
        icon: Send,
      },
    ],
  },
  {
    module: "THEIA",
    label: "THEIA",
    subtitle: "Billing",
    items: [
      {
        name: "Billing Overview",
        href: "/record/billing",
        module: "THEIA",
        access: ["admin", "cashier"],
        icon: Receipt,
      },
      {
        name: "Billing",
        href: "/record/billing/patient",
        module: "THEIA",
        access: ["patient"],
        icon: Receipt,
        mobilePrimary: true,
      },
    ],
  },
  {
    module: "ATHENA",
    label: "ATHENA",
    subtitle: "Clinical Intelligence",
    items: [
      {
        name: "Symptom Keywords",
        href: "/system-settings?cat=keywords",
        module: "ATHENA",
        access: ["admin", "doctor"],
        icon: BrainCircuit,
      },
    ],
  },
  {
    module: "AEGIS",
    label: "AEGIS",
    subtitle: "Administration",
    items: [
      {
        name: "Users",
        href: "/record/users",
        module: "AEGIS",
        access: ["admin"],
        icon: Users,
      },
      {
        name: "Doctors",
        href: "/record/doctors",
        module: "AEGIS",
        access: ["admin"],
        icon: Stethoscope,
      },
      {
        name: "Staffs",
        href: "/record/staffs",
        module: "AEGIS",
        access: ["admin", "doctor"],
        icon: UserRound,
      },
      {
        name: "Settings",
        href: "/system-settings",
        module: "AEGIS",
        access: ["admin"],
        icon: Settings,
      },
    ],
  },
];

export function getNavForRole(role: string): NavGroup[] {
  const normalizedRole = role.toLowerCase();
  return RAW_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.access.includes(normalizedRole)),
  })).filter((group) => group.items.length > 0);
}

export function getPrimaryMobileNav(role: string): {
  primary: NavItem[];
  overflow: NavItem[];
  overflowGroups: NavGroup[];
} {
  const roleGroups = getNavForRole(role);
  const allItems = roleGroups.flatMap((group) => group.items);
  const preferred = allItems.filter((item) => item.mobilePrimary);
  const primary = preferred.slice(0, 4);

  if (primary.length < 4) {
    for (const item of allItems) {
      if (primary.length >= 4) break;
      if (!primary.includes(item)) {
        primary.push(item);
      }
    }
  }

  const primarySet = new Set(primary);
  const overflow = allItems.filter((item) => !primarySet.has(item));
  const overflowGroups = roleGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !primarySet.has(item)),
    }))
    .filter((group) => group.items.length > 0);

  return { primary, overflow, overflowGroups };
}

export function isNavItemActive(
  href: string,
  pathname: string | null,
  role?: string
): boolean {
  if (!pathname) return false;
  if (href.includes("?")) {
    return false;
  }
  if (href === "/") {
    const roleRoot = role ? `/${role.toLowerCase()}` : null;
    return pathname === "/" || (roleRoot !== null && pathname === roleRoot);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function formatSegment(segment: string): string {
  return segment
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const ROLE_ROOTS = new Set([
  "/admin",
  "/doctor",
  "/nurse",
  "/patient",
  "/staff",
  "/lab_technician",
  "/physical_therapist",
  "/cashier",
]);

export function resolveBreadcrumb(
  pathname: string | null,
  role?: string
): ResolvedBreadcrumb {
  if (!pathname || pathname === "/" || ROLE_ROOTS.has(pathname)) {
    return {
      module: "TRIAGE",
      title: "Dashboard",
      trail: ["HYGIEIA", "TRIAGE", "Dashboard"],
    };
  }

  if (pathname === "/patient/self") {
    return {
      module: "ASCLEPIUS",
      title: "Profile",
      trail: ["HYGIEIA", "ASCLEPIUS", "Profile"],
    };
  }

  if (pathname === "/patient/registration") {
    return {
      module: "ASCLEPIUS",
      title: "Registration",
      trail: ["HYGIEIA", "ASCLEPIUS", "Registration"],
    };
  }

  if (/^\/patient\/[^/]+$/.test(pathname)) {
    return {
      module: "ASCLEPIUS",
      title: "Patient Overview",
      trail: ["HYGIEIA", "ASCLEPIUS", "Patient Overview"],
    };
  }

  if (/^\/record\/appointments\/[^/]+$/.test(pathname)) {
    return {
      module: "TRIAGE",
      title: "Appointment Detail",
      trail: ["HYGIEIA", "TRIAGE", "Appointment Detail"],
    };
  }

  if (/^\/record\/doctors\/[^/]+$/.test(pathname)) {
    return {
      module: "AEGIS",
      title: "Doctor Profile",
      trail: ["HYGIEIA", "AEGIS", "Doctor Profile"],
    };
  }

  if (/^\/record\/payments\/[^/]+$/.test(pathname) || pathname.startsWith("/payment/")) {
    return {
      module: "THEIA",
      title: "Payment Detail",
      trail: ["HYGIEIA", "THEIA", "Payment Detail"],
    };
  }

  const candidateGroups = role ? getNavForRole(role) : [...RAW_NAV_GROUPS];
  const allItems = candidateGroups
    .flatMap((group) => group.items)
    .filter((item) => item.href !== "/" && !item.href.includes("?"))
    .sort((a, b) => b.href.length - a.href.length);

  const matched = allItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  if (matched) {
    return {
      module: matched.module,
      title: matched.name,
      trail: ["HYGIEIA", matched.module, matched.name],
    };
  }

  const fallbackAll = RAW_NAV_GROUPS.flatMap((group) => group.items)
    .filter((item) => item.href !== "/" && !item.href.includes("?"))
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  if (fallbackAll) {
    return {
      module: fallbackAll.module,
      title: fallbackAll.name,
      trail: ["HYGIEIA", fallbackAll.module, fallbackAll.name],
    };
  }

  const segments = pathname.split("/").filter(Boolean);
  const title = formatSegment(segments[segments.length - 1] ?? "Overview");
  return {
    module: "TRIAGE",
    title,
    trail: ["HYGIEIA", "TRIAGE", title],
  };
}

import {
  Brain,
  CalendarBlank,
  FileText,
  Flask,
  GearSix,
  House,
  type Icon as PhosphorIcon,
  Pulse,
  Receipt,
  ShareNetwork,
  Stethoscope,
  User,
  Users,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";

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
  icon: PhosphorIcon;
  mobilePrimary?: boolean;
}

export interface PatientNavItem {
  name: string;
  href: string;
  icon: PhosphorIcon;
}

export interface NavGroup {
  module: SubordinateModule;
  label: string;
  subtitle: string;
  items: NavItem[];
}

export interface ResolvedBreadcrumb {
  module: SubordinateModule | null;
  title: string;
  trail: string[];
}

export interface RoleScrubMeta {
  key: "doctor" | "nurse" | "medtech" | "admin" | "cashier" | "patient";
  label: string;
  barClass: string;
  activeBarClass: string;
  badgeClass: string;
  ringClass: string;
}

const ROLE_SCRUB_MAP: Record<string, RoleScrubMeta> = {
  doctor: {
    key: "doctor",
    label: "Doctor",
    barClass: "bg-scrub-doctor",
    activeBarClass: "bg-scrub-doctor",
    badgeClass: "bg-scrub-doctor/15 text-scrub-doctor border-scrub-doctor/30",
    ringClass: "ring-2 ring-scrub-doctor",
  },
  nurse: {
    key: "nurse",
    label: "Nurse",
    barClass: "bg-scrub-nurse",
    activeBarClass: "bg-scrub-nurse",
    badgeClass: "bg-scrub-nurse/15 text-scrub-nurse border-scrub-nurse/30",
    ringClass: "ring-2 ring-scrub-nurse",
  },
  lab_technician: {
    key: "medtech",
    label: "Lab / MedTech",
    barClass: "bg-scrub-medtech",
    activeBarClass: "bg-scrub-medtech",
    badgeClass: "bg-scrub-medtech/15 text-scrub-medtech border-scrub-medtech/30",
    ringClass: "ring-2 ring-scrub-medtech",
  },
  admin: {
    key: "admin",
    label: "Admin",
    barClass: "bg-scrub-admin",
    activeBarClass: "bg-scrub-admin",
    badgeClass: "bg-scrub-admin/15 text-scrub-admin border-scrub-admin/30",
    ringClass: "ring-2 ring-scrub-admin",
  },
  cashier: {
    key: "cashier",
    label: "Cashier",
    barClass: "bg-scrub-cashier",
    activeBarClass: "bg-scrub-cashier",
    badgeClass: "bg-scrub-cashier/15 text-scrub-cashier border-scrub-cashier/30",
    ringClass: "ring-2 ring-scrub-cashier",
  },
  patient: {
    key: "patient",
    label: "Patient",
    barClass: "bg-scrub-patient",
    activeBarClass: "bg-scrub-patient",
    badgeClass:
      "bg-scrub-patient-surface text-scrub-patient-text border-scrub-patient/25",
    ringClass: "ring-2 ring-scrub-patient",
  },
};

const STAFF_ROLES = new Set([
  "admin",
  "doctor",
  "nurse",
  "lab_technician",
  "cashier",
  "physical_therapist",
]);

export function isStaffRole(role: string): boolean {
  return STAFF_ROLES.has(role.trim().toLowerCase());
}

export function getRoleScrubMeta(role: string): RoleScrubMeta {
  const normalized = role.trim().toLowerCase();
  if (normalized === "physical_therapist") {
    return ROLE_SCRUB_MAP.doctor;
  }
  return ROLE_SCRUB_MAP[normalized] ?? ROLE_SCRUB_MAP.patient;
}

const PATIENT_NAV_ITEMS: readonly PatientNavItem[] = [
  { name: "Home", href: "/patient", icon: House },
  { name: "Appointments", href: "/record/appointments", icon: CalendarBlank },
  { name: "My Health", href: "/patient/self", icon: FileText },
  { name: "Billing", href: "/record/billing/patient", icon: Receipt },
];

export function getPatientNav(): PatientNavItem[] {
  return [...PATIENT_NAV_ITEMS];
}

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
        access: ["admin", "doctor", "nurse", "physical_therapist"],
        icon: House,
        mobilePrimary: true,
      },
      {
        name: "Lab Workspace",
        href: "/lab_technician",
        module: "TRIAGE",
        access: ["lab_technician"],
        icon: Flask,
        mobilePrimary: true,
      },
      {
        name: "Cashier Desk",
        href: "/cashier",
        module: "TRIAGE",
        access: ["cashier"],
        icon: Wallet,
        mobilePrimary: true,
      },
      {
        name: "Appointments",
        href: "/record/appointments",
        module: "TRIAGE",
        access: ["admin", "doctor", "nurse", "lab_technician", "cashier"],
        icon: CalendarBlank,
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
        icon: UsersThree,
        mobilePrimary: true,
      },
      {
        name: "Medical Records",
        href: "/record/medical-records",
        module: "ASCLEPIUS",
        access: ["admin", "doctor", "nurse", "lab_technician"],
        icon: Pulse,
        mobilePrimary: true,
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
        icon: ShareNetwork,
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
        icon: Brain,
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
        icon: User,
      },
      {
        name: "Settings",
        href: "/system-settings",
        module: "AEGIS",
        access: ["admin"],
        icon: GearSix,
      },
    ],
  },
];

export function getNavForRole(role: string): NavGroup[] {
  const normalizedRole = role.trim().toLowerCase();
  if (normalizedRole === "patient") {
    return [];
  }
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
    const roleRoot = role ? `/${role.trim().toLowerCase()}` : null;
    return pathname === "/" || (roleRoot !== null && pathname === roleRoot);
  }
  if (href === "/patient") {
    return pathname === "/patient" || pathname === "/";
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

function resolvePatientTitle(pathname: string | null): string {
  if (!pathname || pathname === "/" || pathname === "/patient") {
    return "Home";
  }
  if (pathname === "/patient/self") return "My Health";
  if (pathname.startsWith("/patient/registration")) return "Registration";
  if (pathname.startsWith("/record/appointments/")) return "Appointment Detail";
  if (pathname.startsWith("/record/appointments")) return "Appointments";
  if (pathname.startsWith("/record/billing/patient")) return "Billing";
  if (pathname.startsWith("/record/payments/") || pathname.startsWith("/payment/")) {
    return "Payment Detail";
  }
  const segments = pathname.split("/").filter(Boolean);
  return formatSegment(segments[segments.length - 1] ?? "Home");
}

export function resolveBreadcrumb(
  pathname: string | null,
  role?: string
): ResolvedBreadcrumb {
  const normalizedRole = role?.trim().toLowerCase();
  if (normalizedRole === "patient") {
    const title = resolvePatientTitle(pathname);
    return {
      module: null,
      title,
      trail: [title],
    };
  }

  if (pathname === "/lab_technician") {
    return {
      module: "TRIAGE",
      title: "Lab Workspace",
      trail: ["HYGIEIA", "TRIAGE", "Lab Workspace"],
    };
  }

  if (pathname === "/cashier") {
    return {
      module: "TRIAGE",
      title: "Cashier Desk",
      trail: ["HYGIEIA", "TRIAGE", "Cashier Desk"],
    };
  }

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

  if (
    /^\/record\/payments\/[^/]+$/.test(pathname) ||
    pathname.startsWith("/payment/")
  ) {
    return {
      module: "THEIA",
      title: "Payment Detail",
      trail: ["HYGIEIA", "THEIA", "Payment Detail"],
    };
  }

  const candidateGroups = normalizedRole
    ? getNavForRole(normalizedRole)
    : [...RAW_NAV_GROUPS];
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

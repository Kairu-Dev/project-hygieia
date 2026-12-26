import {
  Activity,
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

export interface NavItem {
  name: string;
  href: string;
  access: readonly string[];
  icon: LucideIcon;
  mobilePrimary?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const ACCESS_LEVELS_ALL = [
  "admin",
  "doctor",
  "nurse",
  "lab technician",
  "physical therapist",
  "patient",
] as const;

const RAW_NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "Menu",
    items: [
      {
        name: "Dashboard",
        href: "/",
        access: ACCESS_LEVELS_ALL,
        icon: LayoutDashboard,
        mobilePrimary: true,
      },
      {
        name: "Profile",
        href: "/patient/self",
        access: ["patient"],
        icon: User,
        mobilePrimary: true,
      },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        name: "Users",
        href: "/record/users",
        access: ["admin"],
        icon: Users,
      },
      {
        name: "Doctors",
        href: "/record/doctors",
        access: ["admin"],
        icon: Stethoscope,
      },
      {
        name: "Staffs",
        href: "/record/staffs",
        access: ["admin", "doctor"],
        icon: UserRound,
      },
      {
        name: "Patients",
        href: "/record/patients",
        access: ["admin", "doctor", "nurse"],
        icon: UsersRound,
        mobilePrimary: true,
      },
      {
        name: "Appointments",
        href: "/record/appointments",
        access: ["admin", "doctor", "nurse"],
        icon: CalendarClock,
        mobilePrimary: true,
      },
      {
        name: "Medical Records",
        href: "/record/medical-records",
        access: ["admin", "doctor", "nurse"],
        icon: Activity,
        mobilePrimary: true,
      },
      {
        name: "Billing Overview",
        href: "/record/billing",
        access: ["admin", "doctor"],
        icon: Receipt,
      },
      {
        name: "Appointments",
        href: "/record/appointments",
        access: ["patient"],
        icon: CalendarClock,
        mobilePrimary: true,
      },
      {
        name: "Records",
        href: "/patient/self",
        access: ["patient"],
        icon: FileText,
      },
      {
        name: "Billing",
        href: "/record/billing/patient",
        access: ["patient"],
        icon: Receipt,
        mobilePrimary: true,
      },
      {
        name: "Referrals",
        href: "/doctor/referral-management",
        access: ["doctor"],
        icon: Send,
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        name: "Settings",
        href: "/system-settings",
        access: ["admin", "doctor"],
        icon: Settings,
      },
    ],
  },
];

export function getNavForRole(role: string): NavGroup[] {
  const normalizedRole = role.toLowerCase();
  return RAW_NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => item.access.includes(normalizedRole)),
  })).filter((group) => group.items.length > 0);
}

export function getPrimaryMobileNav(role: string): {
  primary: NavItem[];
  overflow: NavItem[];
} {
  const allItems = getNavForRole(role).flatMap((group) => group.items);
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
  return { primary, overflow };
}

export function isNavItemActive(
  href: string,
  pathname: string | null,
  role?: string
): boolean {
  if (!pathname) return false;
  if (href === "/") {
    const roleRoot = role ? `/${role.toLowerCase()}` : null;
    return pathname === "/" || (roleRoot !== null && pathname === roleRoot);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

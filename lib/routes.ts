type RouteAccessProps = {
  [key: string]: string[];
};

export const routeAccess: RouteAccessProps = {
  "/admin(.*)": ["admin"],
  "/patient/registration(.*)": ["patient"],
  "/patient(.*)": ["patient", "admin", "doctor", "nurse"],
  "/doctor(.*)": ["doctor"],
  "/nurse(.*)": ["nurse", "admin"],
  "/lab_technician(.*)": ["lab_technician", "admin"],
  "/cashier(.*)": ["cashier", "admin"],
  "/staff(.*)": ["nurse", "lab_technician", "cashier"],
  "/system-settings(.*)": ["admin", "doctor"],
  "/record/users": ["admin"],
  "/record/doctors": ["admin"],
  "/record/doctors(.*)": ["admin", "doctor"],
  "/record/staffs": ["admin", "doctor"],
  "/record/patients": ["admin", "doctor", "nurse"],
  "/record/appointments(.*)": [
    "admin",
    "doctor",
    "nurse",
    "lab_technician",
    "cashier",
    "patient",
  ],
  "/record/billing/patient(.*)": ["patient", "admin", "cashier"],
  "/record/billing(.*)": ["admin", "cashier"],
  "/record/medical-records(.*)": ["admin", "doctor", "nurse", "lab_technician"],
  "/record/payments(.*)": ["patient", "admin", "cashier"],
  "/payment(.*)": ["patient", "admin", "cashier"],
};

const ROLE_HOME_PATHS: Record<string, string> = {
  admin: "/admin",
  doctor: "/doctor",
  nurse: "/nurse",
  patient: "/patient",
  lab_technician: "/lab_technician",
  cashier: "/cashier",
  "sign-in": "/sign-in",
};

export function getRoleHomePath(role?: string | null): string {
  if (!role) {
    return "/sign-in";
  }
  const normalized = role.trim().toLowerCase();
  if (!normalized) {
    return "/sign-in";
  }
  return ROLE_HOME_PATHS[normalized] ?? "/patient";
}

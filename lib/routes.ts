type RouteAccessProps = {
  [key: string]: string[];
};

export const routeAccess: RouteAccessProps = {
  "/admin(.*)": ["admin"],
  "/patient/registration(.*)": ["patient"],
  "/patient(.*)": ["patient", "admin", "doctor", "nurse"],
  "/doctor(.*)": ["doctor"],
  "/nurse(.*)": ["nurse", "admin"],
  "/staff(.*)": ["nurse", "lab_technician", "cashier"],
  "/system-settings(.*)": ["admin"],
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
  "/record/payments(.*)": ["admin", "cashier"],
  "/payment(.*)": ["patient", "admin", "cashier"],
};
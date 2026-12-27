"use client";

import * as React from "react";

export interface ActivePatientSummary {
  id: string;
  fullName: string;
  mrn?: string;
  ageSex?: string;
  allergies?: string | null;
}

interface ActivePatientContextValue {
  activePatient: ActivePatientSummary | null;
  setActivePatient: (patient: ActivePatientSummary | null) => void;
}

const ActivePatientContext = React.createContext<ActivePatientContextValue>({
  activePatient: null,
  setActivePatient: () => {},
});

export function ActivePatientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activePatient, setActivePatient] =
    React.useState<ActivePatientSummary | null>(null);

  const value = React.useMemo(
    () => ({ activePatient, setActivePatient }),
    [activePatient]
  );

  return (
    <ActivePatientContext.Provider value={value}>
      {children}
    </ActivePatientContext.Provider>
  );
}

export function useActivePatient(): ActivePatientContextValue {
  return React.useContext(ActivePatientContext);
}

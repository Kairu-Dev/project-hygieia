"use client";

import * as React from "react";
import {
  useActivePatient,
  type ActivePatientSummary,
} from "@/components/shell/active-patient-context";

export function ActivePatientSync({
  id,
  fullName,
  mrn,
  ageSex,
  allergies,
}: ActivePatientSummary) {
  const { setActivePatient } = useActivePatient();

  React.useEffect(() => {
    setActivePatient({ id, fullName, mrn, ageSex, allergies });
    return () => {
      setActivePatient(null);
    };
  }, [id, fullName, mrn, ageSex, allergies, setActivePatient]);

  return null;
}

const LEADING_DOCTOR_PREFIX_RE = /^(?:dr\.?\s+)+/i;

export function formatDoctorName(name?: string | null): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "";

  const stripped = trimmed.replace(LEADING_DOCTOR_PREFIX_RE, "").trim();
  if (!stripped) return "";

  return `Dr. ${stripped}`;
}

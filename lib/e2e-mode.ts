export function isE2ETestMode(): boolean {
  return (
    process.env.E2E_TEST === "true" && process.env.NODE_ENV !== "production"
  );
}

export function isE2ETestMode(): boolean {
  if (process.env.E2E_TEST !== "true") {
    return false;
  }
  if (process.env.VERCEL_ENV === "production") {
    return false;
  }
  if (process.env.NODE_ENV !== "production") {
    return true;
  }
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const secretKey = process.env.CLERK_SECRET_KEY ?? "";
  return pubKey.startsWith("pk_test_") && secretKey.startsWith("sk_test_");
}

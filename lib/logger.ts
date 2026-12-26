import { randomUUID } from "node:crypto";

export interface ErrorLogResult {
  correlationId: string;
}

export function logServerError(
  scope: string,
  error: unknown,
  context?: Record<string, string | number | boolean | null | undefined>
): ErrorLogResult {
  const correlationId = randomUUID();
  const errorName = error instanceof Error ? error.name : "UnknownError";

  const safeContext: Record<string, string | number | boolean | null> = {};
  if (context) {
    for (const [key, value] of Object.entries(context)) {
      if (value !== undefined) {
        safeContext[key] = value;
      }
    }
  }

  console.error(
    JSON.stringify({
      level: "error",
      scope,
      correlationId,
      errorName,
      ...safeContext,
    })
  );

  return { correlationId };
}

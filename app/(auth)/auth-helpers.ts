type ClerkRouter = {
  push: (href: string) => void;
};

type FinalizableAuthResource = {
  finalize: (params: {
    navigate: (args: {
      session?: { currentTask?: unknown } | null;
      decorateUrl: (url: string) => string;
    }) => void;
  }) => Promise<{ error?: unknown }>;
};

export function getClerkErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    if ("longMessage" in err && typeof err.longMessage === "string") {
      return err.longMessage;
    }
    if ("message" in err && typeof err.message === "string") {
      return err.message;
    }
  }
  return fallback;
}

export async function finalizeClerkAuth(
  resource: FinalizableAuthResource,
  router: ClerkRouter,
  fallbackError: string
): Promise<string | null> {
  const { error } = await resource.finalize({
    navigate: ({ session, decorateUrl }) => {
      if (session?.currentTask) return;
      const target = decorateUrl("/");
      if (target.startsWith("http")) {
        window.location.href = target;
      } else {
        router.push(target);
      }
    },
  });
  return error ? getClerkErrorMessage(error, fallbackError) : null;
}

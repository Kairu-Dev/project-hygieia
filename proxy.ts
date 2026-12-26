import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getRoleHomePath, routeAccess } from "./lib/routes";

const matchers = Object.entries(routeAccess).map(([route, allowedRoles]) => ({
  pattern: new RegExp(`^${route}$`),
  allowedRoles,
}));

export default clerkMiddleware(async (auth, req) => {
  const { userId, sessionClaims } = await auth();
  const url = new URL(req.url);

  const role =
    userId && sessionClaims?.metadata?.role
      ? sessionClaims.metadata.role.toLowerCase()
      : userId
      ? "patient"
      : "sign-in";

  const matchingRoute = matchers.find(({ pattern }) =>
    pattern.test(url.pathname)
  );

  if (matchingRoute && !matchingRoute.allowedRoles.includes(role)) {
    return NextResponse.redirect(new URL(getRoleHomePath(role), url.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};

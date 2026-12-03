import { clerkMiddleware } from "@clerk/nextjs/server";

// Deny by default: every path not listed here needs a signed-in user.
// Protected pages also check auth themselves.
const publicPaths = ["/", "/marketplace", "/terms", "/privacy", "/sitemap.xml", "/robots.txt"];
const publicTrees = ["/sign-in", "/sign-up", "/suppliers"];

function isPublic(pathname: string) {
  return (
    publicPaths.includes(pathname) ||
    publicTrees.some((root) => pathname === root || pathname.startsWith(`${root}/`))
  );
}

export default clerkMiddleware(
  async (auth, req) => {
    if (!isPublic(req.nextUrl.pathname)) await auth.protect();
  },
  { signInUrl: "/sign-in", signUpUrl: "/sign-up" },
);

export const config = {
  matcher: [
    // Skip Next.js internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};

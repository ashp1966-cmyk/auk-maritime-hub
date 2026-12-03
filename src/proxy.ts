import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupplier } from "@/lib/directory";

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

// With Cache Components the page has sent a 200 before it can look anything up, so an unknown or
// unapproved supplier is answered here. Rewriting to an unmatched path gives the 404 page and status.
async function missingSupplier(req: NextRequest) {
  const id = /^\/suppliers\/([^/]+)\/?$/.exec(req.nextUrl.pathname)?.[1];
  if (!id) return false;
  try {
    return !(await getPublicSupplier(id));
  } catch {
    // The page reports database trouble itself: it must not look like a missing supplier.
    return false;
  }
}

export default clerkMiddleware(
  async (auth, req) => {
    if (!isPublic(req.nextUrl.pathname)) await auth.protect();
    if (await missingSupplier(req)) return NextResponse.rewrite(new URL("/supplier-not-found", req.url));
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

import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupplier } from "@/lib/directory";
import { isCleared } from "@/lib/legal";

// Deny by default: every path not listed here needs a signed-in user.
// Protected pages also check auth themselves.
const publicPaths = ["/", "/marketplace", "/join", "/register", "/terms", "/privacy", "/tiers", "/sitemap.xml", "/robots.txt", "/llms.txt"];
const publicTrees = ["/sign-in", "/sign-up", "/suppliers", "/register"];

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

// Signed-in pages wait until the current terms are accepted. Actions and routes check this themselves.
async function acceptFirst(req: NextRequest, userId: string) {
  const { pathname, search } = req.nextUrl;
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  if (pathname === "/accept" || pathname.startsWith("/api/") || pathname.startsWith("/__clerk")) return null;
  if (await isCleared(userId)) return null;
  const url = new URL("/accept", req.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export default clerkMiddleware(
  async (auth, req) => {
    if (!isPublic(req.nextUrl.pathname)) {
      const { userId } = await auth.protect();
      const redirect = await acceptFirst(req, userId);
      if (redirect) return redirect;
    }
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

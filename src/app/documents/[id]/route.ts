import { auth, currentUser } from "@clerk/nextjs/server";
import { get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orgs, verificationDocs } from "@/db/schema";
import { isPlatformAdmin } from "@/lib/auth";
import { uploadsConfigured } from "@/lib/blob";
import { fileTypes } from "@/lib/documents";

// The only way to read a document. Blobs are private; the blob address never reaches the browser.
const notFound = () => new Response("Not found", { status: 404 });

export async function GET(_: Request, ctx: RouteContext<"/documents/[id]">) {
  const { userId, orgId } = await auth();
  if (!userId) return notFound();
  const id = z.uuid().safeParse((await ctx.params).id);
  if (!id.success) return notFound();

  const [doc] = await getDb()
    .select({ path: verificationDocs.fileUrl, docType: verificationDocs.docType, clerkOrgId: orgs.clerkOrgId })
    .from(verificationDocs)
    .innerJoin(orgs, eq(orgs.id, verificationDocs.orgId))
    .where(eq(verificationDocs.id, id.data));
  if (!doc) return notFound();
  // Members of the owning organisation (as the active organisation) or platform admins.
  if (doc.clerkOrgId !== orgId && !isPlatformAdmin(await currentUser())) return notFound();
  if (!uploadsConfigured()) return new Response("Uploads not configured", { status: 503 });

  const file = await get(doc.path, { access: "private", useCache: false });
  if (!file || file.statusCode !== 200) return notFound();
  const extension = fileTypes[file.blob.contentType];
  if (!extension) return notFound();

  return new Response(file.stream, {
    headers: {
      "Content-Type": file.blob.contentType,
      "Content-Disposition": `inline; filename="${doc.docType}.${extension}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

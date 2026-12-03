import { auth } from "@clerk/nextjs/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { uploadsConfigured } from "@/lib/blob";
import { fileTypes, isEditable, maxFileBytes } from "@/lib/documents";
import { hasAccepted } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";

// Issues short-lived upload tokens. The file is checked again by addDocument before it is recorded.
// There is deliberately no onUploadCompleted callback.
export async function POST(request: Request) {
  if (!uploadsConfigured()) return Response.json({ error: "Uploads not configured" }, { status: 503 });
  const supplier = await getSupplierAdmin();
  if (!supplier || !isEditable(supplier.profile.status)) {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const { userId } = await auth();
  if (!userId || !(await hasAccepted(userId, "supplier_documents"))) {
    return Response.json({ error: "Accept the document consent first" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    if (body.type !== "blob.generate-client-token") return Response.json({ error: "Bad request" }, { status: 400 });
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isOwnPathname(pathname, supplier.org.id)) throw new Error("Bad pathname");
        return {
          allowedContentTypes: Object.keys(fileTypes),
          maximumSizeInBytes: maxFileBytes,
          validUntil: Date.now() + 10 * 60 * 1000,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
    });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Upload could not be started" }, { status: 400 });
  }
}

function isOwnPathname(pathname: string, orgId: string) {
  const prefix = `docs/${orgId}/`;
  return pathname.startsWith(prefix) && /^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(pathname.slice(prefix.length));
}

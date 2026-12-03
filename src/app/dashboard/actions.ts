"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { syncUser } from "@/lib/auth";
import { isCleared } from "@/lib/legal";

export type CreateOrgState = { orgId?: string; error?: string };

export async function createOrganisation(_: CreateOrgState, form: FormData): Promise<CreateOrgState> {
  const { userId } = await auth.protect();
  const name = String(form.get("name") ?? "").trim();
  const role = form.get("role");
  if (!name || name.length > 100) return { error: "Enter an organisation name of up to 100 characters." };
  if (role !== "buyer" && role !== "supplier") return { error: "Choose buyer or supplier." };

  await syncUser();
  if (!(await isCleared(userId))) return { error: "Accept the terms and privacy policy first." };
  try {
    const client = await clerkClient();
    // Public metadata can only be written server-side, so members cannot change the role.
    const org = await client.organizations.createOrganization({
      name,
      createdBy: userId,
      publicMetadata: { role },
    });
    return { orgId: org.id };
  } catch {
    return { error: "The organisation could not be created. Please try again." };
  }
}

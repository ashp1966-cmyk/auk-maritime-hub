import { OrganizationSwitcher } from "@clerk/nextjs";
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { card } from "@/components/ui";
import { syncUser } from "@/lib/auth";
import { CreateOrganisation } from "./create-organisation";

export const metadata: Metadata = { title: "Dashboard" };

async function Account() {
  const { orgId } = await auth.protect();
  const user = await syncUser();
  const org = orgId ? await (await clerkClient()).organizations.getOrganization({ organizationId: orgId }) : null;
  const role = org?.publicMetadata?.role;

  return (
    <>
      <p>Signed in as {user?.fullName ?? user?.primaryEmailAddress?.emailAddress}</p>
      <section className={`${card} grid max-w-xl gap-3 p-6`}>
        <h2 className="text-xl font-bold text-ink">Active organisation</h2>
        {org ? (
          <p>
            {org.name} ({role === "buyer" || role === "supplier" ? role : "role not set"})
          </p>
        ) : (
          <p className="text-text-2">No active organisation.</p>
        )}
        {/* Creation goes through the form below so that every organisation gets a role. */}
        <OrganizationSwitcher
          hidePersonal
          afterSelectOrganizationUrl="/dashboard"
          appearance={{ elements: { organizationSwitcherPopoverActionButton__createOrganization: { display: "none" } } }}
        />
      </section>
      <section className={`${card} grid max-w-xl gap-3 p-6`}>
        <h2 className="text-xl font-bold text-ink">Create organisation</h2>
        <CreateOrganisation />
      </section>
    </>
  );
}

export default function Dashboard() {
  return (
    <SimplePage title="Dashboard">
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Account />
      </Suspense>
    </SimplePage>
  );
}

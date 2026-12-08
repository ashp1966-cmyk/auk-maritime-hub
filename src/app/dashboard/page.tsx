import { OrganizationSwitcher } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { collectionNotice } from "@/app/content-legal";
import { Notice } from "@/components/legal-text";
import { SimplePage } from "@/components/simple-page";
import { buttonPrimary, card } from "@/components/ui";
import { syncUser } from "@/lib/auth";
import { syncActiveOrg } from "@/lib/org";
import { BuyerRequests } from "./buyer-requests";
import { CreateOrganisation } from "./create-organisation";
import { SupplierStatus } from "./supplier-status";

export const metadata: Metadata = { title: "Dashboard" };

async function Account({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const wanted = (await searchParams).role;
  await auth.protect();
  const user = await syncUser();
  const org = await syncActiveOrg();

  return (
    <>
      <p>Signed in as {user?.fullName ?? user?.primaryEmailAddress?.emailAddress}</p>
      <section className={`${card} grid max-w-xl gap-3 p-6`}>
        <h2 className="text-xl font-bold text-ink">Active organisation</h2>
        {org ? (
          <p>
            {org.name} ({org.type ?? "role not set"})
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
      {org?.type === "supplier" && org.id && (
        <SupplierStatus orgId={org.id}>
          {org.isOrgAdmin ? (
            <Link href="/supplier/onboarding" className={`${buttonPrimary} justify-self-start`}>
              Supplier onboarding
            </Link>
          ) : (
            <p className="text-text-2">Ask an organisation admin to complete onboarding.</p>
          )}
        </SupplierStatus>
      )}
      {org?.type === "buyer" && org.id && <BuyerRequests orgId={org.id} />}
      {!org && (
        <section className={`${card} grid max-w-xl gap-3 p-6`}>
          <h2 className="text-xl font-bold text-ink">Create organisation</h2>
          <CreateOrganisation defaultRole={wanted === "buyer" || wanted === "supplier" ? wanted : ""} />
          <Notice text={collectionNotice} />
        </section>
      )}
    </>
  );
}

export default function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  return (
    <SimplePage title="Dashboard">
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Account searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}

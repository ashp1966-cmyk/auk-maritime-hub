import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { acceptDocuments } from "@/app/accept/actions";
import { collectionNotice, documentsConsent, listingConsent } from "@/app/content-legal";
import { ActionForm } from "@/components/action-form";
import { DocumentList } from "@/components/document-list";
import { ConsentBox, Notice } from "@/components/legal-text";
import { PlaceList } from "@/components/place-list";
import { ProfileDetails } from "@/components/profile-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { buttonPrimary, buttonSecondary, card, field } from "@/components/ui";
import { uploadsConfigured } from "@/lib/blob";
import { isEditable } from "@/lib/documents";
import { hasAccepted } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";
import { allPorts, countries } from "@/lib/ports";
import { getDocs, getServiceCategories, getSupplierCategories } from "@/lib/supplier-data";
import { removeDocument, saveProfile, submitProfile } from "./actions";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Supplier onboarding", robots: { index: false } };

const section = `${card} grid max-w-2xl gap-4 p-6`;
const heading = "text-xl font-bold text-ink";

async function Onboarding() {
  const { userId } = await auth.protect();
  const supplier = await getSupplierAdmin();
  if (!supplier) notFound();
  const documentsAccepted = await hasAccepted(userId, "supplier_documents");

  const { org, profile } = supplier;
  const editable = isEditable(profile.status);
  const [docs, chosen, options] = await Promise.all([
    getDocs(org.id),
    getSupplierCategories(org.id),
    getServiceCategories(),
  ]);
  const chosenIds = new Set(chosen.map((c) => c.id));

  return (
    <SimplePage title="Supplier onboarding">
      <p className="flex flex-wrap items-center gap-3">
        {org.name} <StatusBadge status={profile.status} />
        <Link href="/dashboard" className="text-sea underline">
          Back to dashboard
        </Link>
      </p>
      {profile.status === "rejected" && profile.decisionReason && (
        <p className="text-danger">Reason: {profile.decisionReason}</p>
      )}
      {!editable && <p className="text-text-2">This profile is read-only.</p>}

      <section className={section}>
        <h2 className={heading}>Profile</h2>
        {editable ? (
          <ActionForm action={saveProfile}>
            <label className="grid gap-1 text-sm font-semibold">
              Summary
              <textarea name="summary" rows={5} maxLength={2000} defaultValue={profile.summary ?? ""} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Website (optional)
              <input name="website" type="url" maxLength={300} defaultValue={profile.website ?? ""} className={field} />
            </label>
            <PlaceList
              name="countries"
              label="Countries served (separate with commas)"
              addLabel="Add a country from the port register"
              suggestions={countries.map((c) => c.name)}
              defaultValue={profile.countries.join(", ")}
            />
            <PlaceList
              name="ports"
              label="Ports served (separate with commas)"
              addLabel="Add a port from the port register"
              suggestions={allPorts.map((p) => p.name)}
              defaultValue={profile.ports.join(", ")}
            />
            <fieldset className="grid gap-1">
              <legend className="mb-1 text-sm font-semibold">Service categories</legend>
              {options.length === 0 && <p className="text-text-2">No categories are set up yet.</p>}
              {options.map((c) => (
                <label key={c.id} className={`flex items-center gap-2 ${c.parentId ? "ml-6" : ""}`}>
                  <input type="checkbox" name="categories" value={c.id} defaultChecked={chosenIds.has(c.id)} />
                  {c.name}
                </label>
              ))}
            </fieldset>
            <button type="submit" className={`${buttonSecondary} justify-self-start`}>
              Save profile
            </button>
          </ActionForm>
        ) : (
          <ProfileDetails profile={profile} categories={chosen} />
        )}
      </section>

      <section className={section}>
        <h2 className={heading}>Documents</h2>
        <p className="text-sm text-text-2">
          Needed to submit: company registration, tax or VAT number, insurance and two trade references. Add any
          relevant certificates. Remove personal details that are not needed.
        </p>
        <DocumentList
          docs={docs}
          actions={
            editable
              ? (doc) => (
                  <ActionForm action={removeDocument}>
                    <input type="hidden" name="id" value={doc.id} />
                    <button type="submit" className="cursor-pointer justify-self-start text-sm text-danger underline">
                      Remove
                    </button>
                  </ActionForm>
                )
              : undefined
          }
        />
        {editable &&
          (!documentsAccepted ? (
            <ActionForm action={acceptDocuments}>
              <ConsentBox name="consent" text={documentsConsent} />
              <button type="submit" className={`${buttonSecondary} justify-self-start`}>
                Continue to upload
              </button>
            </ActionForm>
          ) : uploadsConfigured() ? (
            <UploadForm orgId={org.id} />
          ) : (
            <p>Uploads not configured</p>
          ))}
      </section>

      {editable && (
        <section className={section}>
          <h2 className={heading}>Submit for review</h2>
          <p className="text-sm text-text-2">
            Save your profile first. After you submit, it cannot be changed until AUK responds.
          </p>
          <ActionForm action={submitProfile}>
            <ConsentBox name="consent" text={listingConsent} />
            <button type="submit" className={`${buttonPrimary} justify-self-start`}>
              Submit
            </button>
          </ActionForm>
        </section>
      )}
      <div className="max-w-2xl">
        <Notice text={collectionNotice} />
      </div>
    </SimplePage>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  );
}

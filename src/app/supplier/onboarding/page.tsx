import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { acceptDocuments } from "@/app/accept/actions";
import { collectionNotice, documentsConsent, listingConsent } from "@/app/content-legal";
import { ActionForm } from "@/components/action-form";
import { AreaPicker } from "@/components/area-picker";
import { DocumentList } from "@/components/document-list";
import { ConsentBox, Notice } from "@/components/legal-text";
import { ProfileDetails } from "@/components/profile-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { SuggestBox } from "@/components/suggest-box";
import { buttonPrimary, buttonSecondary, card, field } from "@/components/ui";
import { uploadsConfigured } from "@/lib/blob";
import { isEditable, requiredDocs } from "@/lib/documents";
import { hasAccepted } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";
import { getOrgSuggestions, maxSuggestions } from "@/lib/suggestions";
import { getDocs, getServiceCategories, getSupplierCategories } from "@/lib/supplier-data";
import {
  removeDocument,
  saveAreas,
  saveBasics,
  saveCategories,
  submitProfile,
  suggestItem,
  withdrawSuggestion,
} from "./actions";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Supplier onboarding" };

const section = `${card} grid max-w-3xl gap-4 p-6`;
const heading = "text-xl font-bold text-ink";
const steps = [
  { key: "profile", label: "Profile" },
  { key: "categories", label: "Categories" },
  { key: "areas", label: "Service areas" },
  { key: "documents", label: "Documents" },
  { key: "review", label: "Review and submit" },
] as const;
type Step = (typeof steps)[number]["key"];
const isStep = (value: unknown): value is Step => steps.some((s) => s.key === value);

function Progress({ current, done }: { current: Step; done: Record<Step, boolean> }) {
  const finished = steps.filter((s) => s.key !== "review" && done[s.key]).length;
  return (
    <div className="grid max-w-3xl gap-3">
      <p className="text-sm font-semibold">
        Profile {Math.round((finished / 4) * 100)}% complete ({finished} of 4 sections)
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-border" aria-hidden>
        <div className="h-full bg-oxblood" style={{ width: `${(finished / 4) * 100}%` }} />
      </div>
      <ol className="flex flex-wrap gap-2 text-sm">
        {steps.map((s, i) => (
          <li key={s.key}>
            <Link
              href={`/supplier/onboarding?step=${s.key}`}
              aria-current={s.key === current ? "step" : undefined}
              className={`inline-flex items-center gap-1 rounded-auk-sm border px-3 py-1 font-semibold ${
                s.key === current ? "border-oxblood bg-oxblood text-white" : "border-border text-ink hover:bg-sky"
              }`}
            >
              {i + 1}. {s.label}
              {done[s.key] && s.key !== current && <span aria-label="complete">✓</span>}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

const Nav = ({ back, children }: { back?: Step; children?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">
    {back && (
      <Link href={`/supplier/onboarding?step=${back}`} className={buttonSecondary}>
        Back
      </Link>
    )}
    {children}
  </div>
);

async function Onboarding({ searchParams }: Pick<PageProps<"/supplier/onboarding">, "searchParams">) {
  const { userId } = await auth.protect();
  const supplier = await getSupplierAdmin();
  if (!supplier) notFound();
  const documentsAccepted = await hasAccepted(userId, "supplier_documents");

  const { org, profile } = supplier;
  const editable = isEditable(profile.status);
  const [docs, chosen, options, categorySuggestions, portSuggestions] = await Promise.all([
    getDocs(org.id),
    getSupplierCategories(org.id),
    getServiceCategories(),
    getOrgSuggestions(org.id, "category"),
    getOrgSuggestions(org.id, "port"),
  ]);
  const chosenIds = new Set(chosen.map((c) => c.id));

  const raw = (await searchParams).step;
  const step: Step = isStep(raw) ? raw : "profile";
  const docsDone = Object.entries(requiredDocs).every(
    ([type, count]) => docs.filter((d) => d.docType === type && d.status !== "rejected").length >= count,
  );
  const done: Record<Step, boolean> = {
    profile: Boolean(profile.summary),
    categories: chosen.length > 0 || categorySuggestions.some((s) => s.status === "pending"),
    areas: profile.countries.length > 0,
    documents: docsDone,
    review: profile.status === "pending" || profile.status === "approved",
  };

  const header = (
    <>
      <p className="flex flex-wrap items-center gap-3">
        {org.name} <StatusBadge status={profile.status} />
        <Link href="/dashboard" className="text-sea underline">
          Back to dashboard
        </Link>
      </p>
      {profile.status === "rejected" && profile.decisionReason && (
        <p className="text-danger">Reason: {profile.decisionReason}</p>
      )}
    </>
  );

  if (!editable) {
    return (
      <SimplePage title="Supplier onboarding">
        {header}
        <p className="text-text-2">This profile is read-only.</p>
        <section className={section}>
          <h2 className={heading}>Profile</h2>
          <ProfileDetails profile={profile} categories={chosen} />
        </section>
        <section className={section}>
          <h2 className={heading}>Documents</h2>
          <DocumentList docs={docs} />
        </section>
      </SimplePage>
    );
  }

  const documentsList = (
    <DocumentList
      docs={docs}
      actions={(doc) => (
        <ActionForm action={removeDocument}>
          <input type="hidden" name="id" value={doc.id} />
          <button type="submit" className="cursor-pointer justify-self-start text-sm text-danger underline">
            Remove
          </button>
        </ActionForm>
      )}
    />
  );

  return (
    <SimplePage title="Supplier onboarding">
      {header}
      <Progress current={step} done={done} />

      {step === "profile" && (
        <section className={section}>
          <h2 className={heading}>Tell buyers about your company</h2>
          <ActionForm action={saveBasics}>
            <label className="grid gap-1 text-sm font-semibold">
              Summary
              <textarea name="summary" rows={6} maxLength={2000} defaultValue={profile.summary ?? ""} className={field} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Website (optional)
              <input name="website" type="url" maxLength={300} defaultValue={profile.website ?? ""} className={field} />
            </label>
            <button type="submit" className={`${buttonPrimary} justify-self-start`}>
              Save and continue
            </button>
          </ActionForm>
        </section>
      )}

      {step === "categories" && (
        <section className={section}>
          <h2 className={heading}>Which services do you offer?</h2>
          <ActionForm action={saveCategories}>
            <fieldset className="grid gap-1">
              <legend className="mb-1 text-sm text-text-2">Select the categories that match your business.</legend>
              {options.length === 0 && <p className="text-text-2">No categories are set up yet.</p>}
              {options.map((c) => (
                <label key={c.id} className={`flex items-center gap-2 ${c.parentId ? "ml-6" : ""}`}>
                  <input type="checkbox" name="categories" value={c.id} defaultChecked={chosenIds.has(c.id)} />
                  {c.name}
                </label>
              ))}
            </fieldset>
            <Nav back="profile">
              <button type="submit" className={buttonPrimary}>
                Save and continue
              </button>
            </Nav>
          </ActionForm>
          <SuggestBox
            kind="category"
            title="Missing a category?"
            placeholder="Type a category name"
            max={maxSuggestions}
            items={categorySuggestions}
            suggest={suggestItem}
            withdraw={withdrawSuggestion}
          />
        </section>
      )}

      {step === "areas" && (
        <section className={section}>
          <h2 className={heading}>Where can you provide service?</h2>
          <ActionForm action={saveAreas}>
            <AreaPicker defaultCountries={profile.countries} defaultPorts={profile.ports} />
            <Nav back="categories">
              <button type="submit" className={buttonPrimary}>
                Save and continue
              </button>
            </Nav>
          </ActionForm>
          <SuggestBox
            kind="port"
            title="Missing a port?"
            placeholder="Type a port name"
            max={maxSuggestions}
            items={portSuggestions}
            suggest={suggestItem}
            withdraw={withdrawSuggestion}
          />
        </section>
      )}

      {step === "documents" && (
        <section className={section}>
          <h2 className={heading}>Documents</h2>
          <p className="text-sm text-text-2">
            Needed to submit: company registration, tax or VAT number, insurance and two trade references. Add any
            relevant certificates. Remove personal details that are not needed.
          </p>
          {documentsList}
          {!documentsAccepted ? (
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
          )}
          <Nav back="areas">
            <Link href="/supplier/onboarding?step=review" className={buttonPrimary}>
              Continue
            </Link>
          </Nav>
        </section>
      )}

      {step === "review" && (
        <section className={section}>
          <h2 className={heading}>Review and submit</h2>
          <ul className="grid gap-1 text-sm">
            {steps
              .filter((s) => s.key !== "review")
              .map((s) => (
                <li key={s.key}>
                  <span aria-hidden>{done[s.key] ? "✓" : "○"}</span>{" "}
                  <Link href={`/supplier/onboarding?step=${s.key}`} className="text-sea underline">
                    {s.label}
                  </Link>{" "}
                  <span className="text-text-2">{done[s.key] ? "complete" : "still to do"}</span>
                </li>
              ))}
          </ul>
          <p className="text-sm text-text-2">
            AUK reviews your profile and documents before it is listed in the directory. After you submit, it cannot be
            changed until AUK responds.
          </p>
          <ActionForm action={submitProfile}>
            <ConsentBox name="consent" text={listingConsent} />
            <Nav back="documents">
              <button type="submit" className={buttonPrimary}>
                Submit for review
              </button>
            </Nav>
          </ActionForm>
        </section>
      )}

      <div className="max-w-3xl">
        <Notice text={collectionNotice} />
      </div>
    </SimplePage>
  );
}

export default function Page({ searchParams }: PageProps<"/supplier/onboarding">) {
  return (
    <Suspense>
      <Onboarding searchParams={searchParams} />
    </Suspense>
  );
}

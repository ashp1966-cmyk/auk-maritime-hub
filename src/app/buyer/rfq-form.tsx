import { messagingNotice } from "@/app/content-legal";
import { ActionForm } from "@/components/action-form";
import { Disclaimer } from "@/components/disclaimer";
import { Notice } from "@/components/legal-text";
import { PlaceOptions } from "@/components/place-options";
import { buttonPrimary, buttonSecondary, field } from "@/components/ui";
import { categoryLabel, otherDetailsMin } from "@/lib/categories";
import { getApprovedSupplierOptions } from "@/lib/directory";
import { getServiceCategories } from "@/lib/supplier-data";
import { saveRfq } from "./actions";

const label = "grid gap-1 text-sm font-semibold";

export type RfqDefaults = {
  id?: string;
  categoryId?: string;
  title?: string;
  details?: string | null;
  country?: string | null;
  port?: string | null;
  deadline?: string;
  visibility?: "open" | "targeted";
  suppliers?: string[];
};

// Render only after getBuyer() has passed.
export async function RfqForm({ defaults = {} }: { defaults?: RfqDefaults }) {
  const [categories, suppliers] = await Promise.all([getServiceCategories(), getApprovedSupplierOptions()]);
  const chosen = new Set(defaults.suppliers);
  // Chosen suppliers first, so that a prefilled one is in view.
  const ordered = [...suppliers].sort((a, b) => Number(chosen.has(b.orgId)) - Number(chosen.has(a.orgId)));
  const visibility = defaults.visibility ?? "open";

  return (
    <ActionForm action={saveRfq}>
      <input type="hidden" name="id" value={defaults.id ?? ""} />
      <label className={label}>
        Category
        <select name="categoryId" required defaultValue={defaults.categoryId ?? ""} className={field}>
          <option value="">Choose a category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryLabel(c)}
            </option>
          ))}
        </select>
      </label>
      <label className={label}>
        Title
        <input name="title" required maxLength={150} defaultValue={defaults.title} className={field} />
      </label>
      <label className={label}>
        Details (leave out personal information; at least {otherDetailsMin} characters for Other)
        <textarea name="details" rows={6} maxLength={4000} defaultValue={defaults.details ?? ""} className={field} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Country
          <input name="country" list="country-options" maxLength={80} defaultValue={defaults.country ?? ""} className={field} />
        </label>
        <label className={label}>
          Port
          <input name="port" list="port-options" maxLength={80} defaultValue={defaults.port ?? ""} className={field} />
        </label>
      </div>
      <PlaceOptions />
      <label className={label}>
        Response deadline
        <input name="deadline" type="date" required defaultValue={defaults.deadline} className={field} />
      </label>
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-semibold">Visibility</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="visibility" value="open" defaultChecked={visibility === "open"} />
          Open to all approved suppliers in the category
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="visibility" value="targeted" defaultChecked={visibility === "targeted"} />
          Targeted at the suppliers I pick
        </label>
      </fieldset>
      <fieldset className="grid max-h-64 gap-1 overflow-y-auto rounded-auk-sm border border-border p-3">
        <legend className="text-sm font-semibold">Suppliers (targeted requests only)</legend>
        {ordered.length === 0 && <p className="text-text-2">No approved suppliers yet.</p>}
        {ordered.map((s) => (
          <label key={s.orgId} className="flex items-center gap-2">
            <input type="checkbox" name="suppliers" value={s.orgId} defaultChecked={chosen.has(s.orgId)} />
            {s.name}
          </label>
        ))}
      </fieldset>
      <Disclaimer kind="request" />
      <div className="flex flex-wrap gap-3">
        <button type="submit" name="intent" value="publish" className={buttonPrimary}>
          Publish
        </button>
        <button type="submit" name="intent" value="draft" className={buttonSecondary}>
          Save as draft
        </button>
      </div>
      <Notice text={messagingNotice} />
    </ActionForm>
  );
}

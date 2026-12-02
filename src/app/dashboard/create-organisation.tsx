"use client";

import { useOrganizationList } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { buttonPrimary } from "@/components/ui";
import { createOrganisation, type CreateOrgState } from "./actions";

const field = "w-full rounded-auk-sm border border-border bg-surface px-3 py-2";

export function CreateOrganisation() {
  const [state, action, pending] = useActionState<CreateOrgState, FormData>(createOrganisation, {});
  const { setActive } = useOrganizationList();
  const router = useRouter();

  useEffect(() => {
    if (state.orgId && setActive) {
      setActive({ organization: state.orgId }).then(() => router.refresh());
    }
  }, [state.orgId, setActive, router]);

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1 text-sm font-semibold">
        Organisation name
        <input name="name" required maxLength={100} className={field} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Organisation role
        <select name="role" required defaultValue="" className={field}>
          <option value="" disabled>
            Choose one
          </option>
          <option value="buyer">Buyer</option>
          <option value="supplier">Supplier</option>
        </select>
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${buttonPrimary} justify-self-start disabled:opacity-60`}>
        {pending ? "Creating" : "Create organisation"}
      </button>
    </form>
  );
}

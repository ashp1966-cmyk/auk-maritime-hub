"use client";

import { ActionForm, type ActionState } from "./action-form";
import { buttonSecondary, field } from "./ui";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;
export type Suggestion = { id: string; name: string; status: string; reason: string | null };

const statusText: Record<string, string> = {
  pending: "Waiting for AUK",
  approved: "Approved",
  rejected: "Not approved",
};

// "Missing a category?" and "Missing a port?": the supplier proposes one and AUK decides.
export function SuggestBox({
  kind,
  title,
  placeholder,
  max,
  items,
  suggest,
  withdraw,
}: {
  kind: "category" | "port";
  title: string;
  placeholder: string;
  max: number;
  items: Suggestion[];
  suggest: Action;
  withdraw: Action;
}) {
  return (
    <div className="grid gap-3 rounded-auk-md border border-border bg-sky p-4">
      <div>
        <h3 className="font-bold text-ink">{title}</h3>
        <p className="text-sm text-text-2">Suggest your own. AUK reviews it and adds it if it fits. Up to {max}.</p>
      </div>
      <ActionForm action={suggest}>
        <input type="hidden" name="kind" value={kind} />
        <span className="flex gap-2">
          <input name="name" required minLength={2} maxLength={80} placeholder={placeholder} className={field} />
          <button type="submit" className={buttonSecondary}>
            Suggest
          </button>
        </span>
      </ActionForm>
      {items.length > 0 && (
        <ul className="grid gap-2 text-sm">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3">
              <span className="font-semibold">{item.name}</span>
              <span className="text-text-2">{statusText[item.status] ?? item.status}</span>
              {item.status === "rejected" && item.reason && <span className="text-danger">{item.reason}</span>}
              {item.status === "pending" && (
                <ActionForm action={withdraw}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="cursor-pointer justify-self-start text-danger underline">
                    Withdraw
                  </button>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

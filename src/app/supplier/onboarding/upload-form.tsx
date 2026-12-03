"use client";

import { upload } from "@vercel/blob/client";
import { useState, useTransition } from "react";
import type { ActionState } from "@/components/action-form";
import { buttonSecondary, field } from "@/components/ui";
import { docTypeKeys, docTypes, fileTypes, maxFileBytes, type DocType } from "@/lib/documents";
import { addDocument } from "./actions";

export function UploadForm({ orgId }: { orgId: string }) {
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();

  function onSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File;
    const extension = fileTypes[file.type];
    if (!extension || file.size > maxFileBytes) {
      setState({ error: "Only PDF, JPG or PNG files of up to 10 MB are accepted." });
      return;
    }
    setState({});
    start(async () => {
      try {
        // A random name, so the original file name (which may hold personal data) is not kept.
        const blob = await upload(`docs/${orgId}/${crypto.randomUUID()}.${extension}`, file, {
          access: "private",
          contentType: file.type,
          handleUploadUrl: "/api/uploads",
        });
        const result = await addDocument({
          pathname: blob.pathname,
          docType: data.get("docType") as DocType,
          expiresAt: String(data.get("expiresAt") ?? ""),
        });
        setState(result);
        if (result.ok) form.reset();
      } catch {
        setState({ error: "The upload failed. Please try again." });
      }
    });
  }

  return (
    <form onSubmit={onSubmit}>
      <fieldset disabled={pending} className="grid gap-4 disabled:opacity-60">
        <label className="grid gap-1 text-sm font-semibold">
          Document type
          <select name="docType" required defaultValue="" className={field}>
            <option value="" disabled>
              Choose one
            </option>
            {docTypeKeys.map((type) => (
              <option key={type} value={type}>
                {docTypes[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          File (PDF, JPG or PNG, up to 10 MB)
          <input name="file" type="file" required accept={Object.keys(fileTypes).join(",")} className={field} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Expiry date (optional)
          <input name="expiresAt" type="date" className={field} />
        </label>
        <button type="submit" className={`${buttonSecondary} justify-self-start`}>
          {pending ? "Uploading" : "Upload document"}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state.ok && (
          <p role="status" className="text-sm text-success">
            {state.ok}
          </p>
        )}
      </fieldset>
    </form>
  );
}

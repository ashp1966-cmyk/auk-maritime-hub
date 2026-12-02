"use client";

import { useRef, useState } from "react";
import { buttonPrimary, buttonSecondary } from "./ui";

const services = [
  "Ship inspection or survey",
  "Audit (ISM, ISPS, MLC, internal)",
  "Chartering or voyage support",
  "Port or coastal study",
  "Planned maintenance support",
  "Training",
  "Logistics or freight",
  "Something else",
];

const control =
  "w-full min-w-0 rounded-auk-sm border border-border bg-surface px-3 py-2 text-base font-normal text-text aria-invalid:border-danger";
const label = "grid content-start gap-1 text-sm font-semibold";

type Prepared = { text: string; mailto: string };

export function RequestForm() {
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [errors, setErrors] = useState({ name: false, email: false });
  const [copyLabel, setCopyLabel] = useState("Copy request");
  const textRef = useRef<HTMLPreElement>(null);

  // Nothing is sent: this only prepares text for email or copying.
  function prepare(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const missing = { name: !get("name"), email: !get("email") };
    setErrors(missing);
    if (missing.name || missing.email) {
      form.querySelector<HTMLInputElement>(`[name="${missing.name ? "name" : "email"}"]`)?.focus();
      setPrepared(null);
      return;
    }
    const text = [
      "Service request",
      `Name: ${get("name")}`,
      `Company: ${get("company") || "-"}`,
      `Email: ${get("email")}`,
      `Phone: ${get("phone") || "-"}`,
      `Service: ${get("service")}`,
      `Location: ${get("where") || "-"}`,
      `Details: ${get("details") || "-"}`,
    ].join("\n");
    const subject = encodeURIComponent(`Service request: ${get("service")}`);
    setPrepared({ text, mailto: `mailto:info@auk-maritime.com?subject=${subject}&body=${encodeURIComponent(text)}` });
    setCopyLabel("Copy request");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(prepared?.text ?? "");
      setCopyLabel("Copied");
    } catch {
      if (textRef.current) window.getSelection()?.selectAllChildren(textRef.current);
      setCopyLabel("Selected, press copy");
    }
  }

  return (
    <form
      noValidate
      onSubmit={prepare}
      className="grid min-w-0 gap-4 rounded-auk-md border border-border bg-surface p-6 text-text shadow-auk"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Your name
          <input name="name" required autoComplete="name" aria-invalid={errors.name} className={control} />
          {errors.name && <span className="font-normal text-danger">Enter your name.</span>}
        </label>
        <label className={label}>
          Company
          <input name="company" autoComplete="organization" className={control} />
        </label>
        <label className={label}>
          Email
          <input name="email" type="email" required autoComplete="email" aria-invalid={errors.email} className={control} />
          {errors.email && <span className="font-normal text-danger">Enter your email address.</span>}
        </label>
        <label className={label}>
          Phone or WhatsApp
          <input name="phone" autoComplete="tel" className={control} />
        </label>
        <label className={label}>
          Service
          <select name="service" className={control}>
            {services.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Port or country
          <input name="where" placeholder="e.g. Richards Bay" className={control} />
        </label>
      </div>
      <label className={label}>
        What do you need?
        <textarea
          name="details"
          placeholder="Vessel type, cargo, dates, anything that helps us scope it"
          className={`${control} min-h-24 resize-y`}
        />
      </label>
      <button type="submit" className={buttonPrimary}>
        Prepare my request
      </button>
      <div role="status">
        {prepared && (
          <div className="grid gap-3 rounded-auk-sm border border-sea bg-sky p-4 text-sm">
            <strong>Your request is ready. Send it to AUK:</strong>
            <pre ref={textRef} className="whitespace-pre-wrap break-words font-sans">
              {prepared.text}
            </pre>
            <div className="flex flex-wrap gap-3">
              <a href={prepared.mailto} className={buttonSecondary}>
                Open in my email
              </a>
              <button type="button" onClick={copy} className={buttonSecondary}>
                {copyLabel}
              </button>
            </div>
            <span>
              Send it to <strong>info@auk-maritime.com</strong> or WhatsApp +27 67 045 1672. Opening it in your email
              app is the quickest way.
            </span>
          </div>
        )}
      </div>
    </form>
  );
}

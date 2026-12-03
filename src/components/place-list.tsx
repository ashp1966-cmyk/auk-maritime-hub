"use client";

import { useRef } from "react";
import { buttonSecondary, field } from "./ui";

// A datalist cannot suggest into a comma-separated box, so a second field adds one entry at a time.
export function PlaceList({
  name,
  label,
  addLabel,
  suggestions,
  defaultValue,
}: {
  name: string;
  label: string;
  addLabel: string;
  suggestions: string[];
  defaultValue: string;
}) {
  const list = useRef<HTMLTextAreaElement>(null);
  const entry = useRef<HTMLInputElement>(null);

  function add() {
    const value = entry.current?.value.trim();
    if (!value || !list.current || !entry.current) return;
    const current = list.current.value.trim().replace(/,$/, "");
    list.current.value = current ? `${current}, ${value}` : value;
    entry.current.value = "";
  }

  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-sm font-semibold">
        {label}
        <textarea ref={list} name={name} rows={2} defaultValue={defaultValue} className={field} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        {addLabel}
        <span className="flex gap-2">
          <input
            ref={entry}
            list={`${name}-suggestions`}
            maxLength={80}
            className={field}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <button type="button" onClick={add} className={buttonSecondary}>
            Add
          </button>
        </span>
      </label>
      <datalist id={`${name}-suggestions`}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

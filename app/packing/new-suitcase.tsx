"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewSuitcase() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const create = async (form: HTMLFormElement) => {
    const data = Object.fromEntries(new FormData(form));
    const res = await fetch("/api/suitcases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setError(json.error || "Couldn't create it.");
    router.push(`/packing/${json.id}`);
  };

  if (!open)
    return (
      <button className="tile" onClick={() => setOpen(true)}>
        <div className="cover one">
          <div className="empty">+ New suitcase</div>
        </div>
      </button>
    );

  return (
    <form
      className="cover one new-trip"
      onSubmit={(e) => {
        e.preventDefault();
        create(e.currentTarget);
      }}
    >
      <div>
        <label className="field">
          <input name="name" placeholder="Trip, e.g. Paris" autoFocus maxLength={60} />
        </label>
        <label className="field">
          <span className="g">Leave</span>
          <input name="startDate" type="date" />
        </label>
        <label className="field">
          <span className="g">Return</span>
          <input name="endDate" type="date" />
        </label>
        {error && <span className="err">{error}</span>}
        <div className="actions">
          <button type="submit" className="u">
            Create
          </button>
          <button type="button" className="g" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

// A quiet, boutique-style dropdown: a plain list in a white panel with a hairline border.
export default function CategorySelect({
  value,
  categories,
  onPick,
  onNew,
}: {
  value: string;
  categories: string[];
  onPick: (c: string) => void;
  onNew: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const options = [...categories, NEW];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = () => {
    setActive(Math.max(0, categories.indexOf(value)));
    setOpen(true);
  };

  const choose = (o: string) => {
    setOpen(false);
    if (o === NEW) onNew();
    else if (o !== value) onPick(o);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, options.length - 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
    else if (e.key === "Enter" || e.key === " ") choose(options[active]);
    else if (e.key === "Escape" || e.key === "Tab") return setOpen(false);
    else return;
    e.preventDefault();
  };

  return (
    <div className={`csel${open ? " open" : ""}`} ref={root}>
      <button
        type="button"
        className={`field csel-btn${value ? "" : " need"}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Category: ${value || "none"}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        {value || "Choose a category"}
      </button>
      {open && (
        <ul className="csel-list" role="listbox" ref={list}>
          {options.map((o, i) => (
            <li
              key={o}
              role="option"
              aria-selected={o === value}
              className={`${i === active ? "act" : ""}${o === value ? " cur" : ""}${o === NEW ? " new" : ""}`}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o)}
            >
              {o === NEW ? "+ New category" : o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const NEW = "__new__";

"use client";

import { useEffect } from "react";

// A centered panel over a dimmed page (a bottom sheet on phones). Esc or clicking outside closes it.
export default function Sheet({
  title,
  tools,
  onClose,
  children,
  narrow = false,
  wide = false,
}: {
  narrow?: boolean;
  wide?: boolean;
  title: React.ReactNode;
  tools?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className={`sheet${narrow ? " narrow" : ""}${wide ? " wide" : ""}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="h">
          <span>{title}</span>
          <span className="tools">
            {tools}
            <button onClick={onClose}>Done</button>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

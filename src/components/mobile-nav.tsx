"use client";

import { useRef, useState } from "react";

export function MobileNav({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="mobile-nav" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button type="button" className="mobile-menu-button" ref={trigger} onClick={() => setOpen(!open)}
        aria-label={label} aria-expanded={open} aria-controls="mobile-nav-panel">
        <span aria-hidden="true" />
      </button>
      <nav id="mobile-nav-panel" className="mobile-nav-panel" hidden={!open} aria-label={label}>
        {items.map(({ href, label }) => <a key={href} href={href} onClick={(event) => {
          const target = document.getElementById(href.slice(1));
          if (target) {
            event.preventDefault();
            history.pushState(null, "", href);
            target.focus();
          }
          setOpen(false);
        }}>{label}</a>)}
      </nav>
    </div>
  );
}

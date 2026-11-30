"use client";

// Site navigation. At lg and up the links sit inline in the header. Below lg
// a hamburger button opens them as a full-width panel under the header.
// The panel closes on a link click, on a route change, and on Escape.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export interface NavItem {
  href: string;
  label: string;
}

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export function SiteNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the panel when the route changes (back/forward, or a link elsewhere).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const link = (n: NavItem, mobile: boolean) => {
    const current = isCurrent(pathname, n.href);
    return (
      <Link
        key={n.href}
        href={n.href}
        aria-current={current ? "page" : undefined}
        onClick={() => setOpen(false)}
        className={
          (mobile ? "block px-3 py-2.5 text-base " : "px-2.5 py-1 ") +
          "rounded transition-colors hover:text-fg hover:bg-panel-2 " +
          (current ? "text-fg bg-panel-2" : "text-muted")
        }
      >
        {n.label}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Main" className="hidden lg:flex flex-wrap gap-0.5 text-sm">
        {items.map((n) => link(n, false))}
      </nav>

      <button
        type="button"
        className="lg:hidden ml-auto inline-flex items-center justify-center w-10 h-10 rounded text-fg hover:bg-panel-2"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      <nav
        id="mobile-nav"
        aria-label="Main"
        hidden={!open}
        className="lg:hidden absolute left-0 right-0 top-full border-b bg-panel px-2 py-2 max-h-[calc(100vh-3.5rem)] overflow-y-auto shadow-lg"
      >
        {items.map((n) => link(n, true))}
      </nav>
    </>
  );
}

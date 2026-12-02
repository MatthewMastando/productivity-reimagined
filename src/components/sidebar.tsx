"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, CheckSquare, FileText, Inbox, LogOut } from "lucide-react";
import clsx from "clsx";

const NAV = [
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
];

export function Sidebar({ email, signOut }: { email: string; signOut: () => Promise<void> }) {
  const path = usePathname();
  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-border bg-sidebar px-2 py-3 max-md:hidden">
      <div className="mb-4 flex items-center gap-2 px-2">
        <div className="size-5 rounded-[5px] bg-accent" />
        <span className="text-[13px] font-semibold tracking-tight">Productivity</span>
      </div>
      <nav className="flex flex-col gap-px">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              "flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors",
              path.startsWith(href) ? "bg-hover font-medium text-fg" : "text-muted hover:bg-hover hover:text-fg",
            )}
          >
            <Icon className="size-[15px]" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto flex items-center justify-between gap-2 px-2">
        <span className="truncate text-[12px] text-faint">{email}</span>
        <form action={signOut}>
          <button title="Sign out" className="rounded p-1 text-faint transition-colors hover:bg-hover hover:text-fg">
            <LogOut className="size-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}

/** Bottom tab bar for phones. */
export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 flex h-14 border-t border-border bg-sidebar md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={clsx(
            "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px]",
            path.startsWith(href) ? "text-fg" : "text-faint",
          )}
        >
          <Icon className="size-[18px]" strokeWidth={1.75} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

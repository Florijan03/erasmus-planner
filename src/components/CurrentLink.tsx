"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

// A link that knows when its screen is the one open, e.g. a Trip in the list
// beside it (see Panes).
export function CurrentLink(props: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  return <Link {...props} aria-current={pathname === props.href ? "page" : undefined} />;
}

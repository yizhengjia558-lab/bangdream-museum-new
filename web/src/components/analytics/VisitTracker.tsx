"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isVisitorAnalyticsEnabled, recordVisit } from "@/lib/analytics";
import { isCommunityEnabled, recordCommunityVisit } from "@/lib/community-api";

const SESSION_FLAG_KEY = "bd-home-visit-counted";

function isHomePath(pathname: string) {
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
  const clean = pathname.replace(/\/+$/, "") || "/";
  return clean === "/" || (Boolean(basePath) && clean === basePath);
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || !isHomePath(pathname)) return;

    // Only count once per browser tab/session when entering the Home page,
    // so navigating to subpages and returning to Home won't double-count.
    try {
      if (sessionStorage.getItem(SESSION_FLAG_KEY)) return;
      sessionStorage.setItem(SESSION_FLAG_KEY, "1");
    } catch {
      /* ignore restricted storage */
    }

    // Prefer community Worker page views (already deployed for this site).
    if (isCommunityEnabled()) {
      void recordCommunityVisit("/");
      return;
    }
    if (isVisitorAnalyticsEnabled()) {
      void recordVisit("/");
    }
  }, [pathname]);

  return null;
}

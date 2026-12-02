"use client";

// Instant (0ms delay) Global Navigation Loading Overlay
// Displays GlobalLoadingView immediately on internal route link clicks until the target route commits.

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import GlobalLoadingView from "./global-loading";

export default function GlobalNavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const currentUrl = searchStr ? `${pathname}?${searchStr}` : pathname;

  const [navFromUrl, setNavFromUrl] = useState<string | null>(null);
  const currentUrlRef = useRef(currentUrl);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    currentUrlRef.current = currentUrl;
  }, [currentUrl]);

  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let dest: URL;
      try {
        dest = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (dest.origin !== window.location.origin) return;

      const destUrl = `${dest.pathname}${dest.search}`;
      const activeUrl = currentUrlRef.current;
      if (destUrl === activeUrl) return;

      setNavFromUrl(activeUrl);

      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = setTimeout(() => {
        setNavFromUrl(null);
      }, 8000);
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    };
  }, []);

  const isNavigating = navFromUrl !== null && navFromUrl === currentUrl;
  if (!isNavigating) return null;

  return <GlobalLoadingView overlay label="Loading Page..." />;
}

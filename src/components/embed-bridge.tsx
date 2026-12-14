"use client";

import { useEffect } from "react";

// Used when the Hub is shown inside the auk-maritime.com WordPress page (an iframe).
// It tells the parent page how tall the Hub is, so the frame has no inner scrollbar,
// and sends links out of the frame. It does nothing when the Hub is opened normally.
export function EmbedBridge() {
  useEffect(() => {
    if (window.parent === window) return;
    const root = document.documentElement;
    root.style.height = "auto";
    document.body.style.minHeight = "0";

    const send = (message: object) => window.parent.postMessage(message, "*");
    const sendHeight = () => send({ aukHubH: Math.ceil(document.body.getBoundingClientRect().height) });
    const observer = new ResizeObserver(sendHeight);
    observer.observe(document.body);
    sendHeight();

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
        // In-page link: the frame itself does not scroll, so ask the parent page to.
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (target) {
          event.preventDefault();
          send({ aukHubY: Math.round(target.getBoundingClientRect().top + window.scrollY) });
        }
        return;
      }
      // Any other link opens the full Hub in the browser tab, not inside the frame.
      event.preventDefault();
      window.open(link.href, "_top");
    };
    document.addEventListener("click", onClick);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}

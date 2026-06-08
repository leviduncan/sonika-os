"use client";

import { useEffect } from "react";

// Registers the service worker so the app is installable (add-to-home-screen)
// and has an offline fallback (PLAN.md §6 PWA). No-op if unsupported.
export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}

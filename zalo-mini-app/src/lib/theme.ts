import { useEffect, useState } from "react";
import { getSystemInfo } from "zmp-sdk/apis";

const KEY = "kback-theme";
export type Theme = "light" | "dark";

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  window.dispatchEvent(new Event("kback-theme"));
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
}

/** Saved choice wins; otherwise follow the Zalo theme when available; default light. */
export function initTheme() {
  let t: Theme = "light";
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
      return;
    }
    t = getSystemInfo().zaloTheme === "dark" ? "dark" : "light";
  } catch {
    /* outside Zalo */
  }
  document.documentElement.dataset.theme = t;
}

/** Live current theme for React (updates when applyTheme runs). */
export function useTheme(): Theme {
  const [t, setT] = useState<Theme>(currentTheme());
  useEffect(() => {
    const on = () => setT(currentTheme());
    window.addEventListener("kback-theme", on);
    return () => window.removeEventListener("kback-theme", on);
  }, []);
  return t;
}

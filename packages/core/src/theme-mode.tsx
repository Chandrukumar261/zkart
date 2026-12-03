"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemeMode = "light" | "dark" | "system";

const THEME_KEY = "zkart_theme_mode_v1";
const THEME_EVENT = "zkart_theme_change";

function readThemeMode(): ThemeMode {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    if (val === "light" || val === "dark" || val === "system") {
      return val;
    }
  } catch {
    // Ignore storage read errors
  }
  return "light";
}

function subscribeTheme(callback: () => void): () => void {
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

function resolveAppliedTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "system" && typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function useThemeMode() {
  const mode = useSyncExternalStore(
    subscribeTheme,
    readThemeMode,
    () => "light" as ThemeMode,
  );

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveAppliedTheme(mode);
    };
    apply();

    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode]);

  const setMode = (next: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignore storage write errors
    }
  };

  return { mode, setMode };
}

export function ThemeModeSwitcher({
  variant = "default",
}: {
  variant?: "default" | "header-dark";
}) {
  const { mode, setMode } = useThemeMode();

  const options: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "Auto", icon: Monitor },
  ];

  const shellClass =
    variant === "header-dark"
      ? "border-white/20 bg-white/10 text-white"
      : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-carbon)]";

  return (
    <div
      role="group"
      aria-label="Display theme mode"
      className={`inline-flex items-center rounded-md border p-0.5 text-[11px] ${shellClass}`}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            title={`${opt.label} mode`}
            aria-pressed={active}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors ${
              active
                ? variant === "header-dark"
                  ? "bg-white text-[#16181a]"
                  : "bg-[var(--ink-carbon)] text-[var(--canvas-porcelain)]"
                : variant === "header-dark"
                  ? "text-white/75 hover:text-white"
                  : "text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
            }`}
          >
            <Icon className="h-3 w-3" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

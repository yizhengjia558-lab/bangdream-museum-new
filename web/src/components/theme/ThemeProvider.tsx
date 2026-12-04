"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isValidOshiBand, type OshiBandId } from "@/lib/oshi-themes";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  oshiBand: OshiBandId;
  setOshiBand: (next: OshiBandId) => void;
}

const OSHI_STORAGE_KEY = "bd-oshi-band";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  oshiBand: "default",
  setOshiBand: () => {},
});

function applyOshiAttribute(id: OshiBandId) {
  if (id === "default") {
    document.documentElement.removeAttribute("data-oshi-band");
  } else {
    document.documentElement.setAttribute("data-oshi-band", id);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [oshiBand, setOshiBandState] = useState<OshiBandId>("default");

  useEffect(() => {
    const stored = localStorage.getItem("bd-theme") as Theme | null;
    if (stored === "dark") {
      setTheme("dark");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }

    const storedOshi = localStorage.getItem(OSHI_STORAGE_KEY);
    if (isValidOshiBand(storedOshi)) {
      setOshiBandState(storedOshi);
      applyOshiAttribute(storedOshi);
    } else {
      applyOshiAttribute("default");
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("bd-theme", next);
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  };

  const setOshiBand = (next: OshiBandId) => {
    setOshiBandState(next);
    try {
      if (next === "default") localStorage.removeItem(OSHI_STORAGE_KEY);
      else localStorage.setItem(OSHI_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    applyOshiAttribute(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, oshiBand, setOshiBand }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

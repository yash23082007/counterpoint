import { useState } from "react";

export type Theme = "light" | "dark";

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  });

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem("counterpoint-theme", newTheme);
    } catch { /* The in-page preference still works without storage. */ }
    document.documentElement.dataset.theme = newTheme;
    
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.content = newTheme === "dark" ? "#11100e" : "#faf8f4";
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return { theme, setTheme, toggleTheme };
}

// Shared by the server layout (inline script) and the client toggle. Keep this
// file free of "use client" so the layout gets the real string.

export type Theme = "light" | "dark";
export const THEME_KEY = "roger:theme";

/** Runs in <head> before first paint: the saved choice, else the OS setting. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

import { useEffect, useLayoutEffect, useState } from "react";

export type AuthPage = "/sign-in" | "/create-account" | "/forgot-password" | "/reset-password";
export type InfoPage = "/terms" | "/privacy" | "/contact";
export type Page = "/" | "/sample" | AuthPage | InfoPage;

function readPage(): Page {
  const path = location.pathname.replace(/\/$/, "");
  switch (path) {
    case "/sample":
    case "/sign-in":
    case "/create-account":
    case "/forgot-password":
    case "/reset-password":
    case "/terms":
    case "/privacy":
    case "/contact":
      return path;
    default:
      return "/";
  }
}

export function usePage(loading: boolean) {
  const [page, setPage] = useState(readPage);

  useEffect(() => {
    const onPop = () => setPage(readPage());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    if (loading) return;
    if (page === "/" && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [page, loading]);

  function navigate(next: Page, replace = false) {
    if (location.pathname === next && !location.hash) return;
    if (replace) history.replaceState(null, "", next);
    else history.pushState(null, "", next);
    setPage(next);
  }

  return { page, navigate };
}

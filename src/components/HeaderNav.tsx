"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export const AUTH_KEY = "briefready_user_v1";

export interface AuthUser {
  name: string;
  email: string;
  role: string;
}

export function HeaderNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const sync = () => {
      try {
        const raw = localStorage.getItem(AUTH_KEY);
        setUser(raw ? (JSON.parse(raw) as AuthUser) : null);
      } catch {
        setUser(null);
      }
    };
    sync();
    window.addEventListener("briefready:auth", sync);
    return () => window.removeEventListener("briefready:auth", sync);
  }, [pathname]);

  function signOut() {
    try {
      localStorage.removeItem(AUTH_KEY);
      window.dispatchEvent(new Event("briefready:auth"));
    } catch {}
    setUser(null);
  }

  return (
    <header>
      <Link href="/" className="brand">
        BriefReady
      </Link>
      <nav className="nav" aria-label="Main navigation">
        <Link href="/" className={pathname === "/" ? "active" : ""}>
          Home
        </Link>
        <Link
          href="/workspace"
          className={pathname === "/workspace" ? "active" : ""}
        >
          Workspace
        </Link>
        {user ? (
          <>
            <span className="nav-user">
              {user.name} ({user.role})
            </span>
            <button
              type="button"
              className="quiet"
              style={{ padding: "6px 12px", fontSize: 13 }}
              onClick={signOut}
            >
              Sign out
            </button>
          </>
        ) : (
          <Link href="/login" className={pathname === "/login" ? "active" : ""}>
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}

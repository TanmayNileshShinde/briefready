"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AUTH_KEY, type AuthUser } from "@/components/HeaderNav";

const PREDEFINED_USERS: Array<AuthUser & { password: string }> = [
  {
    name: "Tanmay Shinde",
    email: "tanmay@briefready.app",
    password: "tara2026",
    role: "Team Lead",
  },
  {
    name: "Antara Parab",
    email: "antara@briefready.app",
    password: "tara2026",
    role: "Reviewer",
  },
  {
    name: "CodeOfDuty Judge",
    email: "judge@codeofduty.in",
    password: "briefready",
    role: "Judge",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const match = PREDEFINED_USERS.find(
      (u) =>
        u.email.toLowerCase() === email.trim().toLowerCase() &&
        u.password === password
    );
    if (!match) {
      setError("Invalid email or password. Use one of the predefined accounts below.");
      return;
    }
    const sessionUser: AuthUser = {
      name: match.name,
      email: match.email,
      role: match.role,
    };
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(sessionUser));
      window.dispatchEvent(new Event("briefready:auth"));
    } catch {}
    router.push("/workspace");
  }

  return (
    <main className="login-wrap">
      <div className="login-card">
        <h1>Sign in to BriefReady</h1>
        <p style={{ fontSize: 14, opacity: 0.8, marginBottom: 16 }}>
          Sign in with a predefined team account, or continue straight to the workspace as a guest.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ display: "block", fontSize: 14, fontWeight: 700 }}>
            Email
            <input
              type="email"
              required
              placeholder="tanmay@briefready.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label
            style={{
              display: "block",
              fontSize: 14,
              fontWeight: 700,
              marginTop: 14,
            }}
          >
            Password
            <input
              type="password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <p
              role="alert"
              style={{
                color: "#b91c1c",
                fontSize: 13,
                marginTop: 10,
                fontWeight: 700,
              }}
            >
              {error}
            </p>
          )}

          <button type="submit" style={{ width: "100%", marginTop: 18 }}>
            Sign in
          </button>
        </form>

        <Link
          href="/workspace"
          className="btn quiet"
          style={{ width: "100%", textAlign: "center", marginTop: 10 }}
        >
          Continue as guest (no sign-in required)
        </Link>

        <div className="demo-box">
          <strong>Predefined accounts (click to fill):</strong>
          <div className="demo-list">
            {PREDEFINED_USERS.map((u) => (
              <button
                key={u.email}
                type="button"
                className="demo-btn"
                onClick={() => {
                  setEmail(u.email);
                  setPassword(u.password);
                  setError("");
                }}
              >
                <span>
                  <b>{u.name}</b> ({u.email})
                </span>
                <span style={{ opacity: 0.7 }}>{u.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

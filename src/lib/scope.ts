export type Scope = { client: string; title: string; agreed: string[]; open: string[] };

export const encodeScope = (s: Scope) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s))));

export function decodeScope(v: string): Scope | null {
  try {
    const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))));
    return typeof s.title === "string" && Array.isArray(s.agreed) && Array.isArray(s.open) ? s : null;
  } catch {
    return null;
  }
}

export async function fingerprint(s: Scope) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(s)));
  return Array.from(new Uint8Array(hash).slice(0, 4), (b) => b.toString(16).padStart(2, "0")).join("");
}

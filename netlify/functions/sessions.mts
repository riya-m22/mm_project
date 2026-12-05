import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";

const SESSION_ID_RE = /^R_\d+_[a-z0-9]+$/;

function getCampaignStore(context: Context) {
  const isProd = context.deploy?.context === "production";
  const name = isProd ? "mom-makhana-prod" : "mom-makhana-preview";
  return getStore({ name, consistency: "strong" });
}

function jsonResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

async function hashIp(ip: string): Promise<string> {
  if (!ip) return "ip_unknown";
  const salt = Netlify.env.get("IP_HASH_SALT") || "makhana-pgp42-anon";
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 6)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `ip_${hex}`;
}

export default async (req: Request, context: Context) => {
  const store = getCampaignStore(context);

  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: "sessions/" });
    const entries = await Promise.all(
      blobs.map((b) => store.get(b.key, { type: "json" }))
    );
    const sessions = entries
      .filter((item): item is Record<string, unknown> => item !== null && typeof item === "object")
      .sort((a, b) => String(a.startedAt ?? "").localeCompare(String(b.startedAt ?? "")));

    return jsonResponse({ sessions });
  }

  if (req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON payload" }, 400);
    }

    if (!body || typeof body !== "object") {
      return jsonResponse({ error: "Invalid session payload" }, 400);
    }

    const session = { ...(body as Record<string, unknown>) };
    const sid = typeof session.sessionId === "string" ? session.sessionId : "";
    if (!SESSION_ID_RE.test(sid)) {
      return jsonResponse({ error: "Invalid sessionId" }, 400);
    }

    session.ipHash = await hashIp(context.ip || "");

    await store.setJSON(`sessions/${sid}`, session);
    return jsonResponse({ ok: true, ipHash: session.ipHash });
  }

  if (req.method === "DELETE") {
    const { blobs } = await store.list({ prefix: "sessions/" });
    await Promise.all(blobs.map((b) => store.delete(b.key)));
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/sessions",
  method: ["GET", "POST", "DELETE"],
};

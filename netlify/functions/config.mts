import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";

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

export default async (req: Request, context: Context) => {
  const store = getCampaignStore(context);

  if (req.method === "GET") {
    const cfg = await store.get("config", { type: "json" });
    if (cfg === null || typeof cfg !== "object") {
      return jsonResponse({ abMode: "auto" });
    }
    const mode = (cfg as Record<string, unknown>).abMode;
    return jsonResponse({
      abMode: mode === "A" || mode === "B" ? mode : "auto",
    });
  }

  if (req.method === "POST") {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON payload" }, 400);
    }

    const rawMode =
      body && typeof body === "object"
        ? (body as Record<string, unknown>).abMode
        : "auto";
    const abMode = rawMode === "A" || rawMode === "B" ? rawMode : "auto";
    const clean = { abMode };
    await store.setJSON("config", clean);
    return jsonResponse(clean);
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/config",
  method: ["GET", "POST"],
};

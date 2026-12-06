import { createHmac, randomUUID } from "node:crypto";
import { saveEnquiry } from "@/server/enquiries/repository";
import { enquirySchema } from "@/lib/enquiry";

const json = (body: object, status: number, headers?: HeadersInit) =>
  Response.json(body, { status, headers });

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return json({ error: "invalid" }, 415);
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "invalid" }, 403);
  if (Number(request.headers.get("content-length")) > 8192) return json({ error: "invalid" }, 413);

  let payload: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 8192) return json({ error: "invalid" }, 413);
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "invalid" }, 400);
  }

  const result = enquirySchema.safeParse(payload);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => String(issue.path[0] ?? "")))];
    return json({ error: "invalid", fields }, 400);
  }
  if (result.data.website) return json({ error: "invalid" }, 400);

  try {
    const secret = process.env.ENQUIRY_RATE_LIMIT_SECRET;
    if (!secret) throw new Error("Missing enquiry rate limit secret.");
    const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : "local";
    if (!ip) throw new Error("Missing Vercel client identifier.");
    const day = new Date().toISOString().slice(0, 10);
    const clientKey = createHmac("sha256", secret).update(`${day}:${ip}`).digest("hex");

    const outcome = await saveEnquiry({ ...result.data, requestId: result.data.requestId ?? randomUUID() }, clientKey);
    if (outcome === "limited") return json({ error: "limited" }, 429, { "Retry-After": "900" });
    return json({ ok: true }, outcome === "saved" ? 201 : 200);
  } catch {
    console.error("Huurbaken enquiry could not be stored.");
    return json({ error: "unavailable" }, 503);
  }
}

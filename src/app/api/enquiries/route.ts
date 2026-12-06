import { createHmac, randomUUID } from "node:crypto";
import { enquirySchema } from "@/lib/enquiry";
import { saveEnquiry } from "@/server/enquiries/repository";

const maxBodyBytes = 8192;

function json(body: object, status: number, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function readBody(request: Request) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > maxBodyBytes) return null;
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    // Cancel oversized or invalid streams without waiting for the remaining upload.
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const encoding = request.headers.get("content-encoding");
  if ((encoding && encoding.toLowerCase() !== "identity") ||
      request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "invalid" }, 415);
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "invalid" }, 403);
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return json({ error: "too_large" }, 413);

  let payload: unknown;
  try {
    const raw = await readBody(request);
    if (raw === null) return json({ error: "too_large" }, 413);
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
    const clientKey = createHmac("sha256", secret).update(ip).digest("hex");

    const outcome = await saveEnquiry({ ...result.data, requestId: result.data.requestId ?? randomUUID() }, clientKey);
    if (outcome === "limited") return json({ error: "limited" }, 429, { "Retry-After": "900" });
    if (outcome === "conflict") return json({ error: "conflict" }, 409);
    return json({ ok: true }, outcome === "saved" ? 201 : 200);
  } catch {
    console.error("Huurbaken enquiry could not be stored.");
    return json({ error: "unavailable" }, 503);
  }
}

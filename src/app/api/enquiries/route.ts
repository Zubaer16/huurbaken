import { saveEnquiry } from "@/server/enquiries/repository";
import { enquirySchema } from "@/server/enquiries/schema";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "invalid" }, { status: 415 });
  }

  const raw = await request.text();
  if (raw.length > 8192) return Response.json({ error: "invalid" }, { status: 413 });

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const result = enquirySchema.safeParse(payload);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => String(issue.path[0] ?? "")))];
    return Response.json({ error: "invalid", fields }, { status: 400 });
  }

  if (result.data.website) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  try {
    await saveEnquiry(result.data);
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    console.error("Huurbaken enquiry could not be stored.");
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

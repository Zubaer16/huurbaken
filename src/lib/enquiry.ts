import { z } from "zod";

export const propertyTypes = ["apartment", "house", "building", "other"] as const;

export const enquirySchema = z.object({
  requestId: z.uuid().optional(),
  locale: z.enum(["nl", "en"]),
  name: z.string().trim().min(2).max(100),
  email: z.union([z.literal(""), z.email().max(254)]),
  phone: z.union([z.literal(""), z.string().regex(/^\+?[0-9 ()-]{7,30}$/).refine((value) => value.replace(/\D/g, "").length >= 7)]),
  location: z.string().trim().min(2).max(120),
  propertyType: z.enum(propertyTypes),
  message: z.string().trim().max(1200),
  website: z.string().max(300),
}).refine(({ email, phone }) => email !== "" || phone !== "", { path: ["contact"] });

export type Enquiry = z.infer<typeof enquirySchema>;

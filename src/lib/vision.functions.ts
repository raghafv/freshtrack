import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { detectGroceriesServer, extractLabelDatesServer, parseReceiptServer } from "@/lib/vision.server";
export type { DetectedGrocery, LabelDates, ReceiptLine } from "@/lib/vision.types";

const imageDataUrl = z
  .string()
  .max(15 * 1024 * 1024)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/);
const imageInput = z.object({ image: imageDataUrl });

export const detectGroceries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => imageInput.parse(input))
  .handler(({ data, context }) => detectGroceriesServer(data.image, context.userId));

export const parseReceipt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => imageInput.parse(input))
  .handler(({ data, context }) => parseReceiptServer(data.image, context.userId));

export const extractLabelDates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => imageInput.parse(input))
  .handler(({ data, context }) => extractLabelDatesServer(data.image, context.userId));
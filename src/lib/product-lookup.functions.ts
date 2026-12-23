import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Exact-barcode lookup in the shared catalog. The table itself is no longer
 * readable in bulk; signed-in users can only fetch one product by its barcode.
 */
export const lookupCatalogProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { barcode: string }) => {
    const barcode = String(data?.barcode ?? "").replace(/\D/g, "").slice(0, 32);
    if (barcode.length < 6) throw new Error("Invalid barcode");
    return { barcode };
  })
  .handler(async ({ data, context }) => {
    // Query as the signed-in user so the products RLS policy applies:
    // callers only see rows they created (admins see all).
    const { data: row, error } = await context.supabase
      .from("products")
      .select("barcode,name,brand,category,size,image_url,shelf_life_days,storage,source")
      .eq("barcode", data.barcode)
      .maybeSingle();
    if (error || !row) return { product: null };

    const storedImage = row.image_url;
    const imagePath = storedImage?.match(/pantry-images\/([^?#]+)/)?.[1] ?? storedImage;
    let imageUrl = storedImage;
    if (imagePath && /^[0-9a-f-]{36}\/[\w-]+\.[a-z0-9]+$/i.test(imagePath)) {
      try {
        const path = decodeURIComponent(imagePath);
        if (!path.startsWith(`${context.userId}/`)) {
          imageUrl = null;
        } else {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: signed, error: signError } = await supabaseAdmin.storage
            .from("pantry-images")
            .createSignedUrl(path, 60 * 60 * 24 * 365);
          if (!signError) imageUrl = signed?.signedUrl ?? null;
        }
      } catch {
        imageUrl = null;
      }
    }
    return { product: { ...row, image_url: imageUrl } };
  });

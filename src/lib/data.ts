import { addedFeedback, bookmarkFeedback, completeFeedback, deleteFeedback, tapFeedback } from "@/lib/feedback";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import type {
  ActivityEntry,
  AppNotification,
  PantryItem,
  ScanEntry,
  ShoppingItem,
  UserSettings,
} from "@/lib/freshtrack";

async function logActivity(action: string, itemName?: string | null, detail?: string | null) {
  await supabase.from("activity_log").insert({
    action,
    item_name: itemName ?? null,
    detail: detail ?? null,
  });
}

async function notify(title: string, body: string, type = "info") {
  await supabase.from("notifications").insert({ title, body, type });
}

/* ----------------------------- storage helpers ----------------------------- */

function extractPantryStoragePath(urlOrPath: string | null | undefined): string | null {
  if (!urlOrPath) return null;
  if (!/^https?:\/\//i.test(urlOrPath)) return PANTRY_PATH_RE.test(urlOrPath) ? urlOrPath : null;
  const match = urlOrPath.match(/pantry-images\/([^?#]+)/);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return null;
    }
  }
  return null;
}

async function purgePantryImages(imageUrls: (string | null | undefined)[]) {
  const paths = imageUrls
    .map(extractPantryStoragePath)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    try {
      await supabase.storage.from("pantry-images").remove(paths);
    } catch {
      // Storage purge errors should not block pantry updates
    }
  }
}

/* ---------------------------------- pantry --------------------------------- */

export function usePantryItems() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pantry", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<PantryItem[]> => {
      const { data, error } = await supabase
        .from("pantry_items")
        .select("*")
        .order("expiry_date", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PantryItem[];
    },
  });
}

export type NewPantryItem = {
  name: string;
  brand?: string | null;
  category: string;
  quantity: number;
  unit: string;
  purchase_date: string;
  expiry_date: string;
  storage: string;
  image_url?: string | null;
  source?: string;
  price?: number | null;
};

const PANTRY_PATH_RE = /^[0-9a-f-]{36}\/[\w-]+\.[a-z0-9]+$/i;

function isPantryStorageReference(ref: string | null | undefined) {
  return Boolean(ref && (PANTRY_PATH_RE.test(ref) || /(?:^|\/)pantry-images\//i.test(ref)));
}

function pantryImagePathFor(ref: string | null | undefined, userId: string | null | undefined) {
  if (!ref || !userId) return null;
  const path = extractPantryStoragePath(ref);
  if (!path || !PANTRY_PATH_RE.test(path) || !path.startsWith(`${userId}/`)) return null;
  return path;
}

/** Keep private pantry references as owned storage paths, never reusable signed links. */
export function pantryImageReferenceForOwner(
  ref: string | null | undefined,
  userId: string | null | undefined,
) {
  if (!ref) return null;
  const path = pantryImagePathFor(ref, userId);
  if (path) return path;
  if (isPantryStorageReference(ref)) return null;
  return ref;
}

export function useAddPantryItem() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (item: NewPantryItem) => {
      const savedItem = item.image_url === undefined
        ? item
        : { ...item, image_url: pantryImageReferenceForOwner(item.image_url, user?.id) };
      const { data, error } = await supabase
        .from("pantry_items")
        .insert({ ...savedItem, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      await logActivity("added", item.name, `${item.quantity} ${item.unit} · ${item.storage}`);
      await notify(
        "Item added to pantry",
        `${item.name} expires on ${item.expiry_date}.`,
        "success",
      );
      return data as PantryItem;
    },
    onSuccess: () => { addedFeedback(); invalidateAll(qc); },
  });
}

export function useUpdatePantryItem() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<NewPantryItem> }) => {
      const savedPatch = patch.image_url === undefined
        ? patch
        : { ...patch, image_url: pantryImageReferenceForOwner(patch.image_url, user?.id) };
      let previousImage: string | null = null;
      if (savedPatch.image_url !== undefined) {
        const { data: existing } = await supabase
          .from("pantry_items")
          .select("image_url")
          .eq("id", id)
          .maybeSingle();
        previousImage = existing?.image_url ?? null;
      }
      const { data, error } = await supabase
        .from("pantry_items")
        .update(savedPatch)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      // Remove the replaced photo so any old links to it stop working.
      if (
        previousImage &&
        previousImage !== savedPatch.image_url &&
        extractPantryStoragePath(previousImage) !== extractPantryStoragePath(savedPatch.image_url)
      ) {
        await purgePantryImages([previousImage]);
      }
      await logActivity("edited", data.name, "Item details updated");
      return data as PantryItem;
    },
    onSuccess: () => { tapFeedback(); invalidateAll(qc); },
  });
}

/** Quick +/- stock adjustment. Removes the item and purges its photo when it reaches zero. */
export function useAdjustQuantity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      item,
      delta,
    }: {
      item: { id: string; name: string; quantity: number; unit: string };
      delta: number;
    }) => {
      const next = Number((Number(item.quantity) + delta).toFixed(2));
      if (next <= 0) {
        const { data: existing } = await supabase
          .from("pantry_items")
          .select("image_url")
          .eq("id", item.id)
          .maybeSingle();

        const { error } = await supabase.from("pantry_items").delete().eq("id", item.id);
        if (error) throw error;

        if (existing?.image_url) {
          await purgePantryImages([existing.image_url]);
        }

        await logActivity("deleted", item.name, "Finished - removed from pantry");
        return { removed: true, quantity: 0 };
      }
      const { error } = await supabase
        .from("pantry_items")
        .update({ quantity: next })
        .eq("id", item.id);
      if (error) throw error;
      await logActivity(
        delta > 0 ? "restocked" : "used",
        item.name,
        `${delta > 0 ? "+" : ""}${delta} ${item.unit} · now ${next} ${item.unit}`,
      );
      return { removed: false, quantity: next };
    },
    onSuccess: () => { tapFeedback(); invalidateAll(qc); },
  });
}

/** Merges a newly added product into an existing pantry entry, keeping history. */
export function useMergePantryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      name: string;
      quantity: number;
      unit: string;
      expiry_date: string;
      addedQuantity: number;
      purchase_date?: string;
      price?: number | null;
    }) => {
      const patch: { quantity: number; expiry_date: string; price?: number } = {
        quantity: input.quantity,
        expiry_date: input.expiry_date,
      };
      if (input.price != null) patch.price = input.price;
      const { error } = await supabase.from("pantry_items").update(patch).eq("id", input.id);

      if (error) throw error;
      await logActivity(
        "added",
        input.name,
        `Merged +${input.addedQuantity} ${input.unit}${
          input.purchase_date ? ` bought ${input.purchase_date}` : ""
        } · now ${input.quantity} ${input.unit}`,
      );
      await notify(
        "Stock merged",
        `${input.name} is now ${input.quantity} ${input.unit} in one entry.`,
        "info",
      );
    },
    onSuccess: () => { addedFeedback(); invalidateAll(qc); },
  });
}

export function useDeletePantryItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: { id: string; name: string; image_url?: string | null }[]) => {
      const ids = items.map((i) => i.id);

      const knownImages = items
        .map((i) => i.image_url)
        .filter(Boolean) as string[];

      let imagesToPurge = knownImages;
      if (knownImages.length < items.length) {
        const { data: dbItems } = await supabase
          .from("pantry_items")
          .select("image_url")
          .in("id", ids);
        imagesToPurge = (dbItems ?? [])
          .map((row) => row.image_url)
          .filter(Boolean) as string[];
      }

      const { error } = await supabase.from("pantry_items").delete().in("id", ids);
      if (error) throw error;

      if (imagesToPurge.length > 0) {
        await purgePantryImages(imagesToPurge);
      }

      await logActivity(
        "deleted",
        items.length === 1 ? items[0].name : `${items.length} items`,
        "Removed from pantry",
      );
    },
    onSuccess: () => { deleteFeedback(); invalidateAll(qc); },
  });
}

/* --------------------------------- shopping -------------------------------- */

export function useShoppingItems() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["shopping", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<ShoppingItem[]> => {
      const { data, error } = await supabase
        .from("shopping_items")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ShoppingItem[];
    },
  });
}

export function useShoppingMutations() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["shopping", user?.id] });

  const add = useMutation({
    mutationFn: async (item: {
      name: string;
      category: string;
      quantity: number;
      unit: string;
    }) => {
      const { error } = await supabase
        .from("shopping_items")
        .insert({ ...item, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => { addedFeedback(); invalidate(); },
  });

  const toggle = useMutation({
    mutationFn: async ({ id, checked }: { id: string; checked: boolean }) => {
      const { error } = await supabase.from("shopping_items").update({ checked }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => { if (v.checked) completeFeedback(); else tapFeedback(); invalidate(); },
  });

  const remove = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("shopping_items").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => { deleteFeedback(); invalidate(); },
  });

  return { add, toggle, remove };
}

/* ------------------------------- notifications ------------------------------ */

export function useNotifications() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notifications", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<AppNotification[]> => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as AppNotification[];
    },
  });
}

export function useNotificationMutations() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["notifications", user?.id] });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("read", false);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const clearAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const create = useMutation({
    mutationFn: async (n: { title: string; body: string; type?: string }) =>
      notify(n.title, n.body, n.type ?? "info"),
    onSuccess: invalidate,
  });

  return { markAllRead, markRead, clearAll, create };
}

/* --------------------------------- activity -------------------------------- */

export function useActivity(limit = 25) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["activity", user?.id, limit],
    enabled: !!user,
    queryFn: async (): Promise<ActivityEntry[]> => {
      const { data, error } = await supabase
        .from("activity_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as ActivityEntry[];
    },
  });
}

/* ----------------------------------- scans --------------------------------- */

export function useScanHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["scans", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<ScanEntry[]> => {
      const { data, error } = await supabase
        .from("scan_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as ScanEntry[];
    },
  });
}

export function useRecordScan() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (scan: { method: string; items_added: number; note?: string }) => {
      const { error } = await supabase.from("scan_history").insert({ ...scan, user_id: user!.id });
      if (error) throw error;
      await logActivity("scan", null, `${scan.method} scan · ${scan.items_added} item(s) added`);
    },
    onSuccess: () => invalidateAll(qc),
  });
}

/* --------------------------------- settings -------------------------------- */

export function useSettings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["settings", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<UserSettings> => {
      const { data, error } = await supabase
        .from("user_settings")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const cur = (data as { currency?: string }).currency;
        if (cur && typeof window !== "undefined") window.localStorage.setItem("ft-currency", cur);
        return data as UserSettings;
      }
      const { data: created, error: insertError } = await supabase
        .from("user_settings")
        .insert({ user_id: user!.id })
        .select()
        .single();
      if (insertError) throw insertError;
      return created as UserSettings;
    },
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<UserSettings>) => {
      const { error } = await supabase
        .from("user_settings")
        .update(patch)
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings", user?.id] }),
  });
}

/* --------------------------------- profile --------------------------------- */

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (patch: {
      full_name?: string;
      avatar_url?: string;
      onboarded_at?: string;
    }) => {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user!.id, ...patch }, { onConflict: "id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile", user?.id] }),
  });
}

/* --------------------------------- storage --------------------------------- */

/** Short lifetime for pantry photo links so replaced/deleted photos stop being viewable quickly. */
const PANTRY_IMAGE_URL_TTL_SECONDS = 60 * 60;

async function uploadToPantryBucket(userId: string, file: File | Blob, ext: string) {
  const safeExt = (ext || "jpg").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${safeExt}`;
  const { error } = await supabase.storage.from("pantry-images").upload(path, file, {
    contentType: file instanceof File ? file.type : "image/jpeg",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

/**
 * Upload a private pantry photo. Returns the storage path (not a link); the
 * photo is shown through short-lived signed links created on demand.
 */
export async function uploadPantryImage(userId: string, file: File | Blob, ext = "jpg") {
  return uploadToPantryBucket(userId, file, ext);
}

/**
 * Upload a private photo for a barcode submission. Store only the object path;
 * admins receive a short-lived signed link while reviewing the submission.
 */
export async function uploadCatalogSubmissionImage(userId: string, file: File | Blob, ext = "jpg") {
  return uploadToPantryBucket(userId, file, ext);
}

/** Resolve a stored pantry photo reference to a short-lived viewable link. */
export function usePantryImageUrl(ref: string | null | undefined) {
  const { user } = useAuth();
  const path = pantryImagePathFor(ref, user?.id);
  const privateReference = isPantryStorageReference(ref);
  const query = useQuery({
    queryKey: ["pantry-image", user?.id, path],
    enabled: Boolean(user?.id && path),
    staleTime: (PANTRY_IMAGE_URL_TTL_SECONDS - 300) * 1000,
    gcTime: (PANTRY_IMAGE_URL_TTL_SECONDS - 300) * 1000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("pantry-images")
        .createSignedUrl(path!, PANTRY_IMAGE_URL_TTL_SECONDS);
      if (error || !data?.signedUrl) return null;
      return data.signedUrl;
    },
  });
  if (!path) return { url: privateReference ? null : ref ?? null, loading: false };
  return { url: query.data ?? null, loading: query.isLoading };
}

export async function deletePantryImage(urlOrPath: string) {
  await purgePantryImages([urlOrPath]);
}

/* ---------------------------------- helpers -------------------------------- */

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["pantry"] });
  qc.invalidateQueries({ queryKey: ["activity"] });
  qc.invalidateQueries({ queryKey: ["notifications"] });
  qc.invalidateQueries({ queryKey: ["scans"] });
}

/* -------------------------------- assistant -------------------------------- */

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export function useAssistantMessages() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["assistant", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<AssistantMessage[]> => {
      const { data, error } = await supabase
        .from("assistant_messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as AssistantMessage[];
    },
  });
}

export function useClearAssistant() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("assistant_messages").delete().eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assistant", user?.id] }),
  });
}

export { logActivity, notify };

// ---------------------------------------------------------------------------
// Saved recipes - AI recipes persist on the home screen after the app closes.
// ---------------------------------------------------------------------------

export interface SavedRecipe {
  id: string;
  title: string;
  emoji: string | null;
  minutes: number | null;
  uses: string[];
  missing: string[];
  steps: string[];
  mode: string;
  created_at: string;
}

export function useSavedRecipes(limit = 20) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["saved-recipes", user?.id, limit],
    enabled: !!user,
    queryFn: async (): Promise<SavedRecipe[]> => {
      const { data, error } = await supabase
        .from("saved_recipes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as SavedRecipe[];
    },
  });
}

export function useRecipeMutations() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["saved-recipes"] });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_recipes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const clearAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("saved_recipes").delete().eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const save = useMutation({
    mutationFn: async (recipe: {
      title: string;
      minutes?: number | null;
      uses?: string[];
      missing?: string[];
      steps?: string[];
      mode?: string;
    }) => {
      const { error } = await supabase.from("saved_recipes").insert({
        user_id: user!.id,
        title: recipe.title,
        emoji: null,
        minutes: recipe.minutes ?? null,
        uses: recipe.uses ?? [],
        missing: recipe.missing ?? [],
        steps: recipe.steps ?? [],
        mode: recipe.mode ?? "surprise",
      });
      if (error) throw error;
    },
    onSuccess: () => { bookmarkFeedback(); invalidate(); },
  });

  return { remove, clearAll, save };
}

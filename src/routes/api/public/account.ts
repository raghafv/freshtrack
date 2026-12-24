import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAccount",
        output: z.object({ email: z.string().nullable(), fullName: z.string().nullable(), currency: z.string() }),
        handler: async ({ supabase, userId }) => {
          const [profile, settings] = await Promise.all([
            supabase.from("profiles").select("email, full_name").eq("id", userId).maybeSingle(),
            supabase.from("user_settings").select("currency").eq("user_id", userId).maybeSingle(),
          ]);
          if (profile.error) throw profile.error;
          if (settings.error) throw settings.error;
          return {
            email: profile.data?.email ?? null,
            fullName: profile.data?.full_name ?? null,
            currency: settings.data?.currency ?? "INR",
          };
        },
      }),
    ),
  },
});

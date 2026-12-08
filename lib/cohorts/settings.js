import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/server";
import { FIXTURES, store } from "./fixtures";

export const DEFAULT_WHATSAPP = "https://chat.whatsapp.com/DTkop0ZD0FH8oAEpVsFTIP";

/* Site settings an admin changes in Settings. Falls back to the defaults if the
   table isn't there yet (supabase/v2.sql not run). */
export const getSettings = cache(async () => {
  const out = { whatsapp: DEFAULT_WHATSAPP };
  if (FIXTURES) return { ...out, whatsapp: store.settings.whatsapp };
  try {
    const { data } = await createAdminClient().from("site_settings").select("key, value");
    for (const r of data || []) if (r.key === "whatsapp_group" && r.value) out.whatsapp = r.value;
  } catch (e) {
    console.error("[settings]", e?.message || e);
  }
  return out;
});

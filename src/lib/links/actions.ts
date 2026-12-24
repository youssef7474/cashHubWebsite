"use server";

import { createClient } from "@/lib/supabase/server";
import { phoneLookupVariants } from "@/lib/reservations/phone";

export type SubscribeResult =
  | { status: "subscribed" }
  | { status: "already" }
  | { status: "invalid_name" }
  | { status: "invalid_phone" }
  | { status: "closed" }
  | { status: "error" };

/**
 * Links page "get our latest updates" card: saves the client (name + phone)
 * in the shop's clients and its website subscribers
 * (platform migration 2027-02-03_website_links_subscribe.sql).
 */
export async function subscribeToShopUpdates(
  shopId: string,
  name: string,
  phone: string,
): Promise<SubscribeResult> {
  const cleanName = name.trim().slice(0, 80);
  if (!cleanName) return { status: "invalid_name" };

  // The number as typed (digits) first: that one is saved for a new client.
  const digits = phone.replace(/\D/g, "");
  const variants = [...new Set([digits, ...phoneLookupVariants(phone)])].filter((value) =>
    /^\d{8,15}$/.test(value),
  );
  if (variants.length === 0) return { status: "invalid_phone" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("subscribe_website_updates", {
    p_shop_id: shopId,
    p_name: cleanName,
    p_phones: variants,
  });

  if (error) {
    const message = error.message ?? "";
    if (message.includes("links_closed")) return { status: "closed" };
    if (message.includes("invalid_name")) return { status: "invalid_name" };
    if (message.includes("invalid_phone")) return { status: "invalid_phone" };
    console.error("Unable to subscribe:", message);
    return { status: "error" };
  }

  return data === "already" ? { status: "already" } : { status: "subscribed" };
}

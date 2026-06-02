import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const listLocations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("locations").select("*").order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const [{ data: loc, error: e1 }, { data: res, error: e2 }] = await Promise.all([
      context.supabase.from("locations").select("*").eq("id", data.id).maybeSingle(),
      context.supabase.from("resources").select("*").eq("location_id", data.id).order("name"),
    ]);
    if (e1) throw new Error(e1.message);
    if (e2) throw new Error(e2.message);
    return { location: loc, resources: res ?? [] };
  });

export const listFavorites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("favorites").select("location_id, locations(*)");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ locationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: existing } = await context.supabase
      .from("favorites").select("location_id")
      .eq("user_id", context.userId).eq("location_id", data.locationId).maybeSingle();
    if (existing) {
      const { error } = await context.supabase.from("favorites")
        .delete().eq("user_id", context.userId).eq("location_id", data.locationId);
      if (error) throw new Error(error.message);
      return { favorited: false };
    }
    const { error } = await context.supabase.from("favorites")
      .insert({ user_id: context.userId, location_id: data.locationId });
    if (error) throw new Error(error.message);
    return { favorited: true };
  });

export const listMyBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("bookings")
      .select("*, resources(name, resource_type, locations(name, building_code))")
      .eq("user_id", context.userId)
      .order("starts_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const createBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    resourceId: z.string().uuid(),
    startsAt: z.string(),
    endsAt: z.string(),
    purpose: z.string().max(200).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    // Check overlap
    const { data: clash } = await context.supabase
      .from("bookings").select("id")
      .eq("resource_id", data.resourceId)
      .lt("starts_at", data.endsAt)
      .gt("ends_at", data.startsAt)
      .limit(1);
    if (clash && clash.length) throw new Error("That time slot is already booked.");

    const { data: row, error } = await context.supabase.from("bookings").insert({
      user_id: context.userId,
      resource_id: data.resourceId,
      starts_at: data.startsAt,
      ends_at: data.endsAt,
      purpose: data.purpose ?? null,
    }).select().single();
    if (error) throw new Error(error.message);
    return row;
  });

export const cancelBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("bookings")
      .delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const dashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ count: locs }, { count: favs }, { data: upcoming }] = await Promise.all([
      context.supabase.from("locations").select("*", { count: "exact", head: true }),
      context.supabase.from("favorites").select("*", { count: "exact", head: true }).eq("user_id", context.userId),
      context.supabase.from("bookings")
        .select("*, resources(name, locations(name))")
        .eq("user_id", context.userId)
        .gte("ends_at", new Date().toISOString())
        .order("starts_at").limit(3),
    ]);
    return { locations: locs ?? 0, favorites: favs ?? 0, upcoming: upcoming ?? [] };
  });

// ───── Canteen / Food ordering ─────

export const listCafeterias = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("locations").select("*").eq("category", "cafeteria").order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listMenu = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ locationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("menu_items").select("*")
      .eq("location_id", data.locationId).eq("is_available", true)
      .order("category").order("name");
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    locationId: z.string().uuid(),
    notes: z.string().max(300).optional(),
    pickupAt: z.string().optional(),
    items: z.array(z.object({
      menuItemId: z.string().uuid(),
      quantity: z.number().int().min(1).max(20),
    })).min(1).max(30),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const ids = data.items.map((i) => i.menuItemId);
    const { data: menu, error: me } = await context.supabase
      .from("menu_items").select("id,name,price,is_available,location_id")
      .in("id", ids);
    if (me) throw new Error(me.message);
    if (!menu || menu.length !== ids.length) throw new Error("Some items are unavailable.");
    if (menu.some((m) => !m.is_available || m.location_id !== data.locationId))
      throw new Error("Items don't belong to this cafeteria.");

    let total = 0;
    const lines = data.items.map((i) => {
      const m = menu.find((x) => x.id === i.menuItemId)!;
      const sub = Number(m.price) * i.quantity;
      total += sub;
      return { menu_item_id: m.id, name: m.name, quantity: i.quantity, unit_price: m.price };
    });

    const { data: order, error: oe } = await context.supabase.from("orders").insert({
      user_id: context.userId,
      location_id: data.locationId,
      status: "pending",
      total,
      notes: data.notes ?? null,
      pickup_at: data.pickupAt ?? null,
    }).select().single();
    if (oe || !order) throw new Error(oe?.message ?? "Failed to create order.");

    const { error: ie } = await context.supabase.from("order_items")
      .insert(lines.map((l) => ({ ...l, order_id: order.id })));
    if (ie) throw new Error(ie.message);
    return order;
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

// ───── Study spaces (libraries + labs) ─────

export const listStudySpaces = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("locations")
      .select("*, resources(*)")
      .in("category", ["library", "lab"])
      .order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });


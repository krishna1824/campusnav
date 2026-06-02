import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listCafeterias, listMenu, placeOrder, listMyOrders } from "@/lib/campus.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Minus, Plus, ShoppingBag, Trash2, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/canteen")({ component: CanteenPage });

type Cart = Record<string, { name: string; price: number; qty: number }>;

function CanteenPage() {
  const cafsFn = useServerFn(listCafeterias);
  const menuFn = useServerFn(listMenu);
  const orderFn = useServerFn(placeOrder);
  const myOrdersFn = useServerFn(listMyOrders);
  const qc = useQueryClient();

  const { data: cafs = [] } = useQuery({ queryKey: ["cafs"], queryFn: () => cafsFn() });
  const [activeId, setActiveId] = useState<string | null>(null);
  const locationId = activeId ?? cafs[0]?.id ?? null;

  const { data: menu = [] } = useQuery({
    queryKey: ["menu", locationId],
    queryFn: () => menuFn({ data: { locationId: locationId! } }),
    enabled: !!locationId,
  });
  const { data: orders = [] } = useQuery({ queryKey: ["myOrders"], queryFn: () => myOrdersFn() });

  const [cart, setCart] = useState<Cart>({});
  const [notes, setNotes] = useState("");
  const total = useMemo(() => Object.values(cart).reduce((s, l) => s + l.price * l.qty, 0), [cart]);

  const add = (id: string, name: string, price: number) =>
    setCart((c) => ({ ...c, [id]: { name, price, qty: (c[id]?.qty ?? 0) + 1 } }));
  const dec = (id: string) =>
    setCart((c) => {
      const q = (c[id]?.qty ?? 0) - 1;
      const next = { ...c };
      if (q <= 0) delete next[id];
      else next[id] = { ...c[id], qty: q };
      return next;
    });

  const place = useMutation({
    mutationFn: () =>
      orderFn({
        data: {
          locationId: locationId!,
          notes: notes || undefined,
          items: Object.entries(cart).map(([menuItemId, l]) => ({ menuItemId, quantity: l.qty })),
        },
      }),
    onSuccess: () => {
      toast.success("Order placed! Pick up at the counter.");
      setCart({}); setNotes("");
      qc.invalidateQueries({ queryKey: ["myOrders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const grouped = useMemo(() => {
    const g: Record<string, typeof menu> = {};
    for (const m of menu) (g[m.category] ??= []).push(m);
    return g;
  }, [menu]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Canteen</h1>
        <p className="text-sm text-muted-foreground">Browse the menu and order food for pickup.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {cafs.map((c) => (
          <Button key={c.id} variant={c.id === locationId ? "default" : "outline"} size="sm"
            onClick={() => { setActiveId(c.id); setCart({}); }}>
            <UtensilsCrossed className="mr-2 h-4 w-4" /> {c.name}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {Object.entries(grouped).map(([cat, rows]) => (
            <Card key={cat}>
              <CardHeader><CardTitle className="text-base capitalize">{cat}</CardTitle></CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {rows.map((m) => (
                  <div key={m.id} className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3">
                    <div className="min-w-0">
                      <div className="font-medium">{m.name}</div>
                      {m.description && <div className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{m.description}</div>}
                      <div className="mt-1 text-sm font-semibold text-primary">₹{Number(m.price).toFixed(0)}</div>
                    </div>
                    {cart[m.id] ? (
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => dec(m.id)}><Minus className="h-3 w-3" /></Button>
                        <span className="w-6 text-center text-sm">{cart[m.id].qty}</span>
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => add(m.id, m.name, Number(m.price))}><Plus className="h-3 w-3" /></Button>
                      </div>
                    ) : (
                      <Button size="sm" onClick={() => add(m.id, m.name, Number(m.price))}>Add</Button>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
          {!menu.length && locationId && (
            <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No items available right now.</CardContent></Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Your cart</CardTitle>
              {Object.keys(cart).length > 0 && (
                <Button size="icon" variant="ghost" onClick={() => setCart({})}><Trash2 className="h-4 w-4" /></Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.keys(cart).length === 0 && <p className="text-sm text-muted-foreground">Cart is empty.</p>}
              {Object.entries(cart).map(([id, l]) => (
                <div key={id} className="flex items-center justify-between text-sm">
                  <div className="min-w-0">
                    <div className="truncate">{l.name}</div>
                    <div className="text-xs text-muted-foreground">₹{l.price.toFixed(0)} × {l.qty}</div>
                  </div>
                  <div className="font-medium">₹{(l.price * l.qty).toFixed(0)}</div>
                </div>
              ))}
              {Object.keys(cart).length > 0 && (
                <>
                  <Input placeholder="Notes (e.g. less spicy)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <div className="flex items-center justify-between border-t pt-3">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <span className="text-lg font-semibold">₹{total.toFixed(0)}</span>
                  </div>
                  <Button className="w-full" disabled={place.isPending} onClick={() => place.mutate()}>
                    {place.isPending ? "Placing…" : "Place order"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Recent orders</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders yet.</p>}
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="rounded-md border bg-card p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">{cafs.find((c) => c.id === o.location_id)?.name ?? "Cafeteria"}</div>
                    <Badge variant="secondary" className="capitalize">{o.status}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {o.order_items?.length ?? 0} item(s) · ₹{Number(o.total).toFixed(0)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

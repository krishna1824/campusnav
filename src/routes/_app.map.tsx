import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listLocations } from "@/lib/campus.functions";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_app/map")({ component: MapPage });

function MapPage() {
  const fn = useServerFn(listLocations);
  const { data = [] } = useQuery({ queryKey: ["locations"], queryFn: () => fn() });
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);

  const filtered = useMemo(
    () => data.filter((l) => l.name.toLowerCase().includes(q.toLowerCase()) || l.category.includes(q.toLowerCase())),
    [data, q]
  );

  const bounds = useMemo(() => {
    if (!data.length) return { minLat: 0, maxLat: 1, minLng: 0, maxLng: 1 };
    const lats = data.map((l) => Number(l.lat));
    const lngs = data.map((l) => Number(l.lng));
    const pad = 0.002;
    return {
      minLat: Math.min(...lats) - pad, maxLat: Math.max(...lats) + pad,
      minLng: Math.min(...lngs) - pad, maxLng: Math.max(...lngs) + pad,
    };
  }, [data]);

  const project = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
    const y = (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 100;
    return { x, y };
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-accent/40 to-secondary">
        <svg className="absolute inset-0 h-full w-full opacity-30" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0 L0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-primary"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#g)" />
        </svg>
        {filtered.map((l) => {
          const { x, y } = project(Number(l.lat), Number(l.lng));
          const isActive = active === l.id;
          return (
            <button key={l.id}
              onMouseEnter={() => setActive(l.id)}
              onClick={() => setActive(l.id)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="group absolute -translate-x-1/2 -translate-y-full">
              <div className={`flex flex-col items-center ${isActive ? "z-10" : ""}`}>
                <div className={`rounded-md border bg-card px-2 py-1 text-xs font-medium shadow-[var(--shadow-soft)] transition ${isActive ? "scale-105 border-primary" : "opacity-90"}`}>
                  {l.name}
                </div>
                <div className={`h-3 w-3 rounded-full border-2 border-card ${isActive ? "bg-primary" : "bg-primary/70"}`} />
              </div>
            </button>
          );
        })}
      </Card>

      <div className="space-y-3">
        <Input placeholder="Search buildings, labs, cafes…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="max-h-[60vh] space-y-2 overflow-auto pr-1">
          {filtered.map((l) => (
            <Link key={l.id} to="/locations/$id" params={{ id: l.id }}
              onMouseEnter={() => setActive(l.id)}
              className="block rounded-lg border bg-card p-3 transition hover:border-primary/40">
              <div className="flex items-center justify-between">
                <div className="font-medium">{l.name}</div>
                <Badge variant="secondary" className="text-[10px]">{l.category}</Badge>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{l.description}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

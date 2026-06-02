import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listLocations } from "@/lib/campus.functions";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, Users } from "lucide-react";

export const Route = createFileRoute("/_app/locations")({ component: LocationsPage });

const CATEGORIES = ["all","building","library","lab","cafeteria","parking","sports","hostel","classroom"] as const;

function LocationsPage() {
  const fn = useServerFn(listLocations);
  const { data = [] } = useQuery({ queryKey: ["locations"], queryFn: () => fn() });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");

  const filtered = data.filter((l) =>
    (cat === "all" || l.category === cat) &&
    (l.name.toLowerCase().includes(q.toLowerCase()) || (l.description ?? "").toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="md:max-w-sm" />
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`rounded-full border px-3 py-1 text-xs capitalize ${cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((l) => (
          <Link key={l.id} to="/locations/$id" params={{ id: l.id }}>
            <Card className="h-full transition hover:border-primary/40 hover:shadow-[var(--shadow-soft)]">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between">
                  <div className="font-display text-lg font-semibold">{l.name}</div>
                  <Badge variant="secondary" className="capitalize">{l.category}</Badge>
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{l.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {l.building_code && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{l.building_code}</span>}
                  {l.opens_at && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{l.opens_at?.slice(0,5)}–{l.closes_at?.slice(0,5)}</span>}
                  {l.capacity && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{l.capacity}</span>}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { dashboardStats, listLocations } from "@/lib/campus.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Star, CalendarCheck, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const statsFn = useServerFn(dashboardStats);
  const locsFn = useServerFn(listLocations);
  const { data: stats } = useQuery({ queryKey: ["dashStats"], queryFn: () => statsFn() });
  const { data: locations = [] } = useQuery({ queryKey: ["locations"], queryFn: () => locsFn() });

  const cards = [
    { label: "Locations", value: stats?.locations ?? "—", icon: Building2 },
    { label: "Favorites", value: stats?.favorites ?? "—", icon: Star },
    { label: "Upcoming bookings", value: stats?.upcoming.length ?? "—", icon: CalendarCheck },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Quick access to your campus and resources.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.label} className="shadow-[var(--shadow-soft)]">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</div>
                <div className="mt-2 font-display text-3xl font-semibold">{c.value}</div>
              </div>
              <div className="rounded-xl bg-accent p-3"><c.icon className="h-5 w-5 text-accent-foreground" /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Explore the campus</CardTitle>
            <Button asChild size="sm" variant="ghost"><Link to="/locations">View all <ArrowRight className="ml-1 h-3 w-3" /></Link></Button>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {locations.slice(0, 6).map((l) => (
              <Link key={l.id} to="/locations/$id" params={{ id: l.id }}
                className="group flex items-start gap-3 rounded-lg border bg-card p-4 transition hover:border-primary/40 hover:shadow-[var(--shadow-soft)]">
                <div className="rounded-md bg-accent p-2"><MapPin className="h-4 w-4 text-accent-foreground" /></div>
                <div className="min-w-0">
                  <div className="truncate font-medium">{l.name}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px]">{l.category}</Badge>
                    <span className="truncate text-xs text-muted-foreground">{l.building_code ?? ""}</span>
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Upcoming bookings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {!stats?.upcoming.length && <p className="text-sm text-muted-foreground">No upcoming bookings.</p>}
            {stats?.upcoming.map((b) => (
              <div key={b.id} className="rounded-lg border p-3">
                <div className="text-sm font-medium">{b.resources?.name}</div>
                <div className="text-xs text-muted-foreground">{b.resources?.locations?.name}</div>
                <div className="mt-1 text-xs">{format(new Date(b.starts_at), "EEE d MMM, HH:mm")} – {format(new Date(b.ends_at), "HH:mm")}</div>
              </div>
            ))}
            <Button asChild size="sm" variant="outline" className="w-full"><Link to="/bookings">Manage bookings</Link></Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

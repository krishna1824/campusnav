import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listStudySpaces, createBooking } from "@/lib/campus.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Clock, FlaskConical, MapPin, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/study")({ component: StudyPage });

function defaultSlot() {
  const start = new Date(Date.now() + 30 * 60 * 1000);
  start.setSeconds(0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return { start: fmt(start), end: fmt(end) };
}

function StudyPage() {
  const fn = useServerFn(listStudySpaces);
  const bookFn = useServerFn(createBooking);
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["studySpaces"], queryFn: () => fn() });

  const [filter, setFilter] = useState<"all" | "library" | "lab">("all");
  const [activeResource, setActiveResource] = useState<string | null>(null);
  const init = useMemo(defaultSlot, []);
  const [start, setStart] = useState(init.start);
  const [end, setEnd] = useState(init.end);
  const [purpose, setPurpose] = useState("");

  const filtered = useMemo(
    () => data.filter((l) => filter === "all" || l.category === filter),
    [data, filter]
  );

  const book = useMutation({
    mutationFn: () =>
      bookFn({
        data: {
          resourceId: activeResource!,
          startsAt: new Date(start).toISOString(),
          endsAt: new Date(end).toISOString(),
          purpose: purpose || undefined,
        },
      }),
    onSuccess: () => {
      toast.success("Study slot booked!");
      setActiveResource(null); setPurpose("");
      qc.invalidateQueries({ queryKey: ["myBookings"] });
      qc.invalidateQueries({ queryKey: ["dashStats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Study Spaces</h1>
          <p className="text-sm text-muted-foreground">Reserve a quiet pod, group room, or lab workstation.</p>
        </div>
        <div className="flex gap-2">
          {(["all", "library", "lab"] as const).map((k) => (
            <Button key={k} size="sm" variant={filter === k ? "default" : "outline"} onClick={() => setFilter(k)}
              className="capitalize">{k === "all" ? "All" : k + "s"}</Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((l) => {
          const Icon = l.category === "library" ? BookOpen : FlaskConical;
          return (
            <Card key={l.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" /> {l.name}
                  </CardTitle>
                  <Badge variant="secondary" className="capitalize">{l.category}</Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {l.building_code && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{l.building_code}</span>}
                  {l.opens_at && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{l.opens_at?.slice(0,5)}–{l.closes_at?.slice(0,5)}</span>}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {(l.resources ?? []).filter((r) => r.is_bookable).map((r) => (
                  <div key={r.id} className="rounded-md border bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground inline-flex items-center gap-1">
                          <Users className="h-3 w-3" /> Up to {r.capacity ?? 1} · {r.resource_type}
                        </div>
                      </div>
                      <Button size="sm" variant={activeResource === r.id ? "default" : "outline"}
                        onClick={() => setActiveResource(activeResource === r.id ? null : r.id)}>
                        {activeResource === r.id ? "Selected" : "Book"}
                      </Button>
                    </div>
                    {activeResource === r.id && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div><Label className="text-xs">Start</Label><Input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></div>
                        <div><Label className="text-xs">End</Label><Input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
                        <div className="sm:col-span-2"><Label className="text-xs">Purpose</Label><Input placeholder="e.g. Exam prep" value={purpose} onChange={(e) => setPurpose(e.target.value)} /></div>
                        <div className="sm:col-span-2">
                          <Button className="w-full" disabled={book.isPending} onClick={() => book.mutate()}>
                            {book.isPending ? "Booking…" : "Confirm study slot"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {!(l.resources ?? []).some((r) => r.is_bookable) && (
                  <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                    No bookable spaces here yet — <Link to="/locations/$id" params={{ id: l.id }} className="underline">view details</Link>.
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
        {!filtered.length && (
          <Card className="md:col-span-2"><CardContent className="py-10 text-center text-sm text-muted-foreground">No spaces match this filter.</CardContent></Card>
        )}
      </div>
    </div>
  );
}

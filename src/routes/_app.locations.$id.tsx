import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLocation, toggleFavorite, createBooking, listFavorites } from "@/lib/campus.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Clock, MapPin, Navigation, Star, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/locations/$id")({ component: LocationDetail });

function openDirections(lat: number, lng: number, name: string) {
  const dest = `${lat},${lng}`;
  const label = encodeURIComponent(name);
  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  if (!navigator.geolocation) {
    return open(`https://www.google.com/maps/dir/?api=1&destination=${dest}&destination_place_id=${label}`);
  }
  toast.message("Getting your location…");
  navigator.geolocation.getCurrentPosition(
    (pos) => open(`https://www.google.com/maps/dir/?api=1&origin=${pos.coords.latitude},${pos.coords.longitude}&destination=${dest}&travelmode=walking`),
    () => open(`https://www.google.com/maps/dir/?api=1&destination=${dest}`),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

function LocationDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getLocation);
  const favFn = useServerFn(toggleFavorite);
  const bookFn = useServerFn(createBooking);
  const favsFn = useServerFn(listFavorites);

  const { data } = useQuery({ queryKey: ["loc", id], queryFn: () => getFn({ data: { id } }) });
  const { data: favs = [] } = useQuery({ queryKey: ["favs"], queryFn: () => favsFn() });
  const isFav = favs.some((f) => f.location_id === id);

  const tFav = useMutation({
    mutationFn: () => favFn({ data: { locationId: id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["favs"] }); qc.invalidateQueries({ queryKey: ["dashStats"] }); },
  });

  const [resourceId, setResourceId] = useState<string>("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [purpose, setPurpose] = useState("");

  const book = useMutation({
    mutationFn: () => bookFn({ data: { resourceId, startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(), purpose } }),
    onSuccess: () => { toast.success("Booking confirmed!"); qc.invalidateQueries({ queryKey: ["myBookings"] }); setStartsAt(""); setEndsAt(""); setPurpose(""); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!data?.location) return <div className="text-muted-foreground">Loading…</div>;
  const l = data.location;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/locations" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to locations
      </Link>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Badge variant="secondary" className="capitalize">{l.category}</Badge>
          <h1 className="mt-2 font-display text-3xl font-semibold">{l.name}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{l.description}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {l.building_code && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{l.building_code} · Floor {l.floor}</span>}
            {l.opens_at && <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" />{l.opens_at?.slice(0,5)}–{l.closes_at?.slice(0,5)}</span>}
            {l.capacity && <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />Cap. {l.capacity}</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(l.amenities ?? []).map((a) => <Badge key={a} variant="outline">{a}</Badge>)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openDirections(Number(l.lat), Number(l.lng), l.name)}>
            <Navigation className="mr-2 h-4 w-4" /> Get directions
          </Button>
          <Button variant={isFav ? "default" : "outline"} onClick={() => tFav.mutate()}>
            <Star className={`mr-2 h-4 w-4 ${isFav ? "fill-current" : ""}`} /> {isFav ? "Favorited" : "Favorite"}
          </Button>
        </div>
      </div>

      {data.resources.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Book a resource</CardTitle></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <Label>Resource</Label>
              <select value={resourceId} onChange={(e) => setResourceId(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm">
                <option value="">Select a resource…</option>
                {data.resources.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.resource_type}</option>)}
              </select>
            </div>
            <div><Label>Start</Label><Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div>
            <div><Label>End</Label><Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></div>
            <div className="md:col-span-2"><Label>Purpose</Label><Input placeholder="e.g. Group study for DBMS" value={purpose} onChange={(e) => setPurpose(e.target.value)} /></div>
            <div className="md:col-span-2">
              <Button disabled={!resourceId || !startsAt || !endsAt || book.isPending} onClick={() => book.mutate()}>
                {book.isPending ? "Booking…" : "Confirm booking"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyBookings, cancelBooking } from "@/lib/campus.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/bookings")({ component: Bookings });

function Bookings() {
  const qc = useQueryClient();
  const listFn = useServerFn(listMyBookings);
  const cancelFn = useServerFn(cancelBooking);
  const { data = [] } = useQuery({ queryKey: ["myBookings"], queryFn: () => listFn() });
  const m = useMutation({
    mutationFn: (id: string) => cancelFn({ data: { id } }),
    onSuccess: () => { toast.success("Booking cancelled"); qc.invalidateQueries({ queryKey: ["myBookings"] }); },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-display text-2xl font-semibold">My bookings</h1>
      {!data.length && <p className="text-sm text-muted-foreground">No bookings yet. Browse locations and reserve a room.</p>}
      <div className="space-y-3">
        {data.map((b) => {
          const upcoming = new Date(b.ends_at) > new Date();
          return (
            <Card key={b.id}>
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{b.resources?.name}</div>
                    <Badge variant={upcoming ? "default" : "secondary"}>{upcoming ? "Upcoming" : "Past"}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{b.resources?.locations?.name} · {b.resources?.locations?.building_code}</div>
                  <div className="mt-1 text-sm">{format(new Date(b.starts_at), "EEE d MMM yyyy · HH:mm")} – {format(new Date(b.ends_at), "HH:mm")}</div>
                  {b.purpose && <div className="text-xs text-muted-foreground">“{b.purpose}”</div>}
                </div>
                {upcoming && <Button variant="outline" size="sm" onClick={() => m.mutate(b.id)}>Cancel</Button>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

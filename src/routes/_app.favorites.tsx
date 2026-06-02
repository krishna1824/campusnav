import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listFavorites } from "@/lib/campus.functions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

export const Route = createFileRoute("/_app/favorites")({ component: Favorites });

function Favorites() {
  const fn = useServerFn(listFavorites);
  const { data = [] } = useQuery({ queryKey: ["favs"], queryFn: () => fn() });

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="font-display text-2xl font-semibold">Favorites</h1>
      {!data.length && <p className="text-sm text-muted-foreground">No favorites yet. Star a location to pin it here.</p>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.map((f) => f.locations && (
          <Link key={f.location_id} to="/locations/$id" params={{ id: f.location_id }}>
            <Card className="h-full transition hover:border-primary/40">
              <CardContent className="space-y-2 p-5">
                <div className="flex items-start justify-between">
                  <div className="font-display text-lg font-semibold">{f.locations.name}</div>
                  <Star className="h-4 w-4 fill-primary text-primary" />
                </div>
                <Badge variant="secondary" className="capitalize">{f.locations.category}</Badge>
                <p className="line-clamp-2 text-sm text-muted-foreground">{f.locations.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

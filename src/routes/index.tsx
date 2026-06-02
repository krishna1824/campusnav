import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MapPin, CalendarCheck, Sparkles, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CampusNav — Smart Campus Navigation & Resource Access" },
      { name: "description", content: "Find buildings, book study rooms and labs, and access campus resources from your phone." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2 font-display text-lg font-semibold">
            <Compass className="h-5 w-5 text-primary" /> CampusNav
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
            <Button asChild size="sm"><Link to="/login">Get started</Link></Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border bg-accent/50 px-3 py-1 text-xs font-medium text-accent-foreground">
                <Sparkles className="h-3 w-3" /> Mobile-first campus computing
              </div>
              <h1 className="mt-6 text-5xl font-bold leading-tight tracking-tight md:text-6xl">
                Your campus,<br/>
                <span className="bg-gradient-to-r from-primary to-[oklch(0.72_0.14_220)] bg-clip-text text-transparent">in your pocket.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-muted-foreground">
                Navigate buildings, find labs and cafeterias, and reserve study rooms in seconds. Built for students on the move.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg"><Link to="/login">Open the app <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
                <Button asChild size="lg" variant="outline"><Link to="/login">Sign in with student ID</Link></Button>
              </div>
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute right-[-10%] top-10 hidden h-[480px] w-[480px] rounded-full bg-primary/10 blur-3xl md:block" />
        </section>

        <section className="border-t bg-card">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-20 md:grid-cols-3">
            {[
              { icon: MapPin, title: "Interactive map", desc: "Live campus map with smart search across buildings, labs, parking and more." },
              { icon: CalendarCheck, title: "Book resources", desc: "Reserve study rooms, GPU workstations and sports courts in a tap." },
              { icon: Sparkles, title: "Personal favorites", desc: "Pin your most-visited places for one-tap navigation between classes." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border bg-background p-6 shadow-[var(--shadow-soft)]">
                <f.icon className="h-6 w-6 text-primary" />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted-foreground">
          © {new Date().getFullYear()} CampusNav — Smart Campus Navigation & Resource Access System
        </div>
      </footer>
    </div>
  );
}

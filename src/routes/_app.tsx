import { createFileRoute, Outlet, useNavigate, Link, useRouterState, useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, SidebarFooter, SidebarHeader,
} from "@/components/ui/sidebar";
import { Compass, LayoutDashboard, Map, Building2, CalendarCheck, Star, LogOut, UtensilsCrossed, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Campus Map", url: "/map", icon: Map },
  { title: "Locations", url: "/locations", icon: Building2 },
  { title: "Study Spaces", url: "/study", icon: BookOpen },
  { title: "Canteen", url: "/canteen", icon: UtensilsCrossed },
  { title: "My Bookings", url: "/bookings", icon: CalendarCheck },
  { title: "Favorites", url: "/favorites", icon: Star },
];

function AppLayout() {
  const { user, loading, signOut } = useAuth();
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });

  useEffect(() => {
    if (!hydrated || loading || user) return;
    navigate({ to: "/login", replace: true });
  }, [hydrated, user, loading, navigate]);

  if (!hydrated || loading) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  }

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <Link to="/dashboard" className="flex items-center gap-2 px-2 py-2 font-display text-base font-semibold">
              <Compass className="h-5 w-5 text-primary" />
              <span className="group-data-[collapsible=icon]:hidden">CampusNav</span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Navigate</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((it) => (
                    <SidebarMenuItem key={it.url}>
                      <SidebarMenuButton asChild isActive={path === it.url}>
                        <Link to={it.url}>
                          <it.icon className="h-4 w-4" />
                          <span>{it.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <div className="px-2 py-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              {user.email}
            </div>
            <Button variant="ghost" size="sm" onClick={() => signOut()} className="justify-start">
              <LogOut className="h-4 w-4" />
              <span className="group-data-[collapsible=icon]:hidden">Sign out</span>
            </Button>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur">
            <SidebarTrigger />
            <div className="font-display text-sm font-medium text-muted-foreground">
              {items.find((i) => i.url === path)?.title ?? "CampusNav"}
            </div>
          </header>
          <main className="flex-1 p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

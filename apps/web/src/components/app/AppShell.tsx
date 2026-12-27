"use client";

import {
  FileText,
  FlaskConical,
  Globe,
  House,
  Inbox,
  List,
  Mail,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import "../../app/shadcn.css";
import "../../app/skin.css";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "../ui/sidebar";

const ICONS = {
  home: House,
  doc: FileText,
  inbox: Inbox,
  list: List,
  flask: FlaskConical,
  mail: Mail,
  globe: Globe,
  users: Users,
  wrench: Wrench,
  settings: Settings,
};

export interface AppPlace {
  href: string;
  /** What is shown. */
  label: string;
  /** The link's full name when it says more than the label, such as a count. */
  name?: string | undefined;
  icon: keyof typeof ICONS;
  current: boolean;
  count?: number | undefined;
  /** Starts a new group in the list. */
  divide?: boolean | undefined;
}

/** On a phone the list of places is a sheet over the page: arriving somewhere shuts it. */
function CloseOnArrival() {
  const path = usePathname();
  const router = useRouter();
  const last = useRef(path);
  const { setOpenMobile } = useSidebar();
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    setOpenMobile(false);
    // The frame is a layout, which does not render again on its own: fetch its counts anew.
    router.refresh();
  }, [path, router, setOpenMobile]);
  return null;
}

/** The one dashboard frame: the places in a sidebar, the account at its foot, the page beside it. */
export function AppShell({
  area,
  places,
  foot,
  children,
}: {
  /** The name of the navigation: "Expert area", "Your account". */
  area: string;
  places: readonly AppPlace[];
  /** Who is signed in, and the way out. */
  foot: ReactNode;
  children: ReactNode;
}) {
  const here = places.find((p) => p.current)?.label ?? area;
  return (
    <SidebarProvider open className="shad" style={{ "--sidebar-width": "14rem" } as CSSProperties}>
      <CloseOnArrival />
      <Sidebar>
        <header>
          <SidebarHeader className="px-4 py-4">
            <Link href="/" className="flex items-center gap-2 text-lg font-medium">
              <span aria-hidden="true" className="size-5 rounded-md bg-primary" />
              Keel
            </Link>
          </SidebarHeader>
        </header>
        <SidebarContent className="px-3">
          <nav aria-label={area}>
            <SidebarMenu>
              {places.map((p) => {
                const Icon = ICONS[p.icon];
                return (
                  <Fragment key={p.href}>
                    {p.divide && (
                      <li aria-hidden="true">
                        <SidebarSeparator className="mx-0 my-1" />
                      </li>
                    )}
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={p.current}
                        className="text-muted-foreground transition-colors duration-200 data-[active=true]:text-foreground"
                      >
                        <Link
                          href={p.href}
                          aria-label={p.name}
                          aria-current={p.current ? "page" : undefined}
                        >
                          <Icon />
                          <span>{p.label}</span>{" "}
                          {p.count ? (
                            <span
                              aria-hidden="true"
                              className="ml-auto text-xs text-muted-foreground tabular-nums"
                            >
                              {p.count}
                            </span>
                          ) : null}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </Fragment>
                );
              })}
            </SidebarMenu>
          </nav>
        </SidebarContent>
        <footer>
          <SidebarFooter className="gap-2 px-4 py-4">{foot}</SidebarFooter>
        </footer>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 md:hidden">
          <SidebarTrigger className="rounded-md border-0 bg-transparent" />
          <span className="text-sm font-medium">{here}</span>
        </header>
        <div className="flex min-w-0 flex-1 flex-col px-4 py-5 md:px-10 md:py-7">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

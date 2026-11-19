import { Link } from '@inertiajs/react';
import { Search, Settings } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { mainNavItems } from '@/components/main-nav-items';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { NotificationBell } from '@/components/notifications/notification-bell';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { visibleNavItems } from '@/lib/navigation';
import { dashboard } from '@/routes';
import { edit } from '@/routes/profile';

const isMac =
    typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);

export function AppSidebar() {
    const can = useCan();
    const { isCurrentUrl } = useCurrentUrl();

    const visibleItems = visibleNavItems(mainNavItems, can);

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <div className="flex items-center gap-1">
                    <SidebarMenu className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" asChild>
                                <Link href={dashboard()} prefetch>
                                    <AppLogo />
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <SidebarTrigger className="shrink-0 group-data-[collapsible=icon]:mx-auto" />
                </div>
                {/* Task 5 swaps this for the real CommandSearch. */}
                <button
                    type="button"
                    data-test="command-search-trigger"
                    className="flex h-9 w-full items-center gap-2 rounded-md bg-sidebar-accent px-2.5 text-sm text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 hover:text-sidebar-accent-foreground focus-visible:ring-2"
                >
                    <Search className="size-4 shrink-0" />
                    <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">
                        Search…
                    </span>
                    <kbd className="font-sans text-xs group-data-[collapsible=icon]:hidden">
                        {isMac ? '⌘K' : 'Ctrl K'}
                    </kbd>
                </button>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={visibleItems} />
            </SidebarContent>

            <SidebarGroup className="px-2 py-0">
                <SidebarMenu>
                    <NotificationBell variant="sidebar" />
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            isActive={isCurrentUrl(edit())}
                            tooltip={{ children: 'Settings' }}
                        >
                            <Link href={edit()} prefetch>
                                <Settings />
                                <span>Settings</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarGroup>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

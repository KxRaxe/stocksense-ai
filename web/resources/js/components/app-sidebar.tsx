import { Link } from '@inertiajs/react';
import { Settings } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import CommandSearch from '@/components/command-search';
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
                <CommandSearch />
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={visibleItems} />
            </SidebarContent>

            <SidebarGroup className="px-2 py-0">
                <SidebarMenu>
                    <NotificationBell />
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            isActive={isCurrentUrl(edit())}
                            tooltip={{ children: 'Settings' }}
                        >
                            <Link
                                href={edit()}
                                prefetch
                                aria-current={
                                    isCurrentUrl(edit()) ? 'page' : undefined
                                }
                            >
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

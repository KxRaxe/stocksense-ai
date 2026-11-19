import { Link, router, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { NotificationContent } from '@/components/notifications/notification-item';
import { Button } from '@/components/ui/button';
import { SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { index, open, readAll } from '@/routes/notifications';

/**
 * The bell: how many notifications are unread, and the latest few. Shows
 * nothing when nobody is signed in. `variant="sidebar"` renders it as a row
 * in the sidebar's lower group.
 */
export function NotificationBell({
    variant = 'icon',
}: {
    variant?: 'icon' | 'sidebar';
}) {
    const { bell } = usePage().props;

    if (!bell) {
        return null;
    }

    const { unread, recent } = bell;
    const label =
        unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';
    const count = unread > 9 ? '9+' : unread;
    const inSidebar = variant === 'sidebar';

    const menu = (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {inSidebar ? (
                    <SidebarMenuButton
                        tooltip={{ children: 'Notifications' }}
                        aria-label={label}
                        data-test="notification-bell"
                    >
                        <Bell />
                        <span>Notifications</span>
                    </SidebarMenuButton>
                ) : (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="relative"
                        aria-label={label}
                        data-test="notification-bell"
                    >
                        <Bell />
                        {unread > 0 && (
                            <span
                                className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border bg-critical px-1 font-mono text-[10px] leading-none font-semibold text-critical-foreground"
                                data-test="unread-count"
                            >
                                {count}
                            </span>
                        )}
                    </Button>
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                side={inSidebar ? 'right' : 'bottom'}
                className="w-80 max-w-[90vw]"
            >
                <div className="flex items-center justify-between pr-1">
                    <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                    {unread > 0 && (
                        <Button
                            variant="link"
                            size="sm"
                            className="h-auto p-1 text-xs"
                            onClick={() =>
                                router.post(
                                    readAll.url(),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                            data-test="mark-all-read"
                        >
                            Mark all as read
                        </Button>
                    )}
                </div>
                <DropdownMenuSeparator />

                {recent.length === 0 ? (
                    <p
                        className="px-2 py-6 text-center text-sm text-muted-foreground"
                        data-test="no-notifications"
                    >
                        Nothing yet.
                    </p>
                ) : (
                    <div className="max-h-96 overflow-y-auto">
                        {recent.map((item) => (
                            <DropdownMenuItem
                                key={item.id}
                                asChild
                                className="items-start"
                            >
                                <Link
                                    href={open(item.id)}
                                    data-test={`notification-${item.id}`}
                                >
                                    <NotificationContent item={item} />
                                </Link>
                            </DropdownMenuItem>
                        ))}
                    </div>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="justify-center">
                    <Link href={index()} data-test="see-all-notifications">
                        See all notifications
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );

    if (!inSidebar) {
        return menu;
    }

    return (
        <SidebarMenuItem>
            {menu}
            {unread > 0 && (
                <>
                    <span
                        className="pointer-events-none absolute top-1.5 right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-semibold text-white tabular-nums group-data-[collapsible=icon]:hidden"
                        data-test="unread-count"
                    >
                        {count}
                    </span>
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 right-1 hidden size-2 rounded-full bg-red-600 group-data-[collapsible=icon]:block"
                    />
                </>
            )}
        </SidebarMenuItem>
    );
}

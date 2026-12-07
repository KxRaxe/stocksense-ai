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
 * nothing when nobody is signed in. It is a row in the sidebar's lower group.
 */
export function NotificationBell() {
    const { bell } = usePage().props;

    if (!bell) {
        return null;
    }

    const { unread, recent } = bell;
    const label =
        unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';
    const count = unread > 9 ? '9+' : unread;

    const menu = (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                    tooltip={{ children: 'Notifications' }}
                    aria-label={label}
                    data-test="notification-bell"
                >
                    <Bell />
                    <span>Notifications</span>
                </SidebarMenuButton>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                side="right"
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

    return (
        <SidebarMenuItem>
            {menu}
            {unread > 0 && (
                <>
                    <span
                        className="pointer-events-none absolute top-1.5 right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-critical px-1.5 text-xs font-semibold text-critical-foreground tabular-nums group-data-[collapsible=icon]:hidden"
                        data-test="unread-count"
                    >
                        {count}
                    </span>
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 right-1 hidden size-2 rounded-full bg-critical group-data-[collapsible=icon]:block dark:bg-critical-foreground"
                    />
                </>
            )}
        </SidebarMenuItem>
    );
}

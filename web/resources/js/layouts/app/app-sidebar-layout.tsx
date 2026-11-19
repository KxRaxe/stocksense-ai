import { usePage } from '@inertiajs/react';
import { AppSidebar } from '@/components/app-sidebar';
import { PageBreadcrumbsContext } from '@/components/heading';
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    const isOpen = usePage().props.sidebarOpen;

    return (
        <SidebarProvider defaultOpen={isOpen}>
            <AppSidebar />
            <SidebarInset className="min-w-0 overflow-x-clip">
                <div className="flex h-12 shrink-0 items-center border-b px-4 md:hidden">
                    <SidebarTrigger className="-ml-1" />
                </div>
                <PageBreadcrumbsContext.Provider value={breadcrumbs}>
                    <div className="px-4 py-6 md:px-8">{children}</div>
                </PageBreadcrumbsContext.Provider>
            </SidebarInset>
        </SidebarProvider>
    );
}

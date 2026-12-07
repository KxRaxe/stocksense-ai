import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import type { BreadcrumbItem } from '@/types';

/** The layout's breadcrumbs, so pages needn't pass them to Heading. */
export const PageBreadcrumbsContext = createContext<BreadcrumbItem[]>([]);

export default function Heading({
    title,
    description,
    variant = 'default',
    actions,
    breadcrumbs,
}: {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
    actions?: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}) {
    const fromContext = useContext(PageBreadcrumbsContext);
    const crumbs = breadcrumbs ?? fromContext;

    if (variant === 'small') {
        return (
            <header>
                <h2 className="mb-0.5 text-base font-medium">{title}</h2>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </header>
        );
    }

    return (
        <header className="space-y-3">
            {crumbs.length > 1 && <Breadcrumbs breadcrumbs={crumbs} />}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-[28px] font-semibold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>
        </header>
    );
}

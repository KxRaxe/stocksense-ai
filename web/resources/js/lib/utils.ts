import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

/** Appends query params to a url, leaving out null and empty values. */
export function withQuery(
    url: string,
    params: Record<string, string | number | null>,
): string {
    const query = new URLSearchParams(
        Object.entries(params)
            .filter(([, value]) => value !== null && value !== '')
            .map(([key, value]) => [key, String(value)]),
    ).toString();

    return query ? `${url}?${query}` : url;
}

/**
 * The link for one tab of a list page: keeps the search, category and import, sets the
 * tab, and drops everything else (page, open product).
 */
export function tabHref(
    url: string,
    filters: Record<string, string | number | null>,
    name: string,
    key: string,
): string {
    return withQuery(url, {
        search: filters.search ?? null,
        category: filters.category ?? null,
        import: filters.import ?? null,
        [name]: key,
    });
}

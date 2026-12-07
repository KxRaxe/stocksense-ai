import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

type DrawerParam<T> = {
    openId: number | null;
    open: (id: number) => void;
    close: () => void;
    drawer: { open: boolean; data: T | null };
};

/** The page's own URL, so server and client agree on the open id. */
const parseUrl = (url: string) => new URL(url, 'http://localhost');

/**
 * A detail drawer that lives in the URL (`?name=<id>`), so a deep link, the
 * back button and a reload all work. Opening and closing reload only the
 * `selected` prop. `selected` is undefined until fetched (a deep link fetches
 * it once on mount) and null when the id is unknown or not allowed, which
 * closes the drawer and drops the stale param.
 */
export function useDrawerParam<T extends { product: { id: number } }>(
    name: string,
    selected: T | null | undefined,
): DrawerParam<T>;
/** `idOf` says which id of `selected` the param names, for rows not keyed by product. */
export function useDrawerParam<T>(
    name: string,
    selected: T | null | undefined,
    idOf: (selected: T) => number,
): DrawerParam<T>;
export function useDrawerParam<T>(
    name: string,
    selected: T | null | undefined,
    idOf: (selected: T) => number = (s) =>
        (s as unknown as { product: { id: number } }).product.id,
): DrawerParam<T> {
    const { pathname, searchParams } = parseUrl(usePage().url);
    const readQuery = () => Object.fromEntries(searchParams);
    const raw = searchParams.get(name) ?? undefined;
    const openId = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;

    const visit = (query: Record<string, string | number>, replace = false) =>
        router.get(pathname, query, {
            replace,
            only: ['selected'],
            preserveState: true,
            preserveScroll: true,
        });

    const open = (id: number) => visit({ ...readQuery(), [name]: id });

    const close = (replace = false) => {
        const { [name]: _closed, ...rest } = readQuery();
        visit(rest, replace);
    };

    // Fetch `selected` whenever it is missing for the open id (a deep link, or a
    // redirect after a decision), once per time it goes missing.
    const requested = useRef<number | null>(null);

    useEffect(() => {
        if (selected !== undefined) {
            requested.current = null;
        } else if (openId !== null && requested.current !== openId) {
            requested.current = openId;
            open(openId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openId, selected]);

    useEffect(() => {
        if (openId !== null && selected === null) {
            close(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openId, selected]);

    // A stale `selected` from a previously opened id must not flash, but while
    // the drawer slides shut it keeps its last content instead of a skeleton.
    const matched =
        selected != null && idOf(selected) === openId ? selected : null;
    const last = useRef<T | null>(null);

    if (matched !== null) {
        last.current = matched;
    }

    const data = matched ?? (openId === null ? last.current : null);

    return {
        openId,
        open,
        close: () => close(),
        drawer: { open: openId !== null && selected !== null, data },
    };
}

/** A plain left-click opens the drawer; ctrl, cmd, shift or middle-click keep the link behaviour. */
export function openOnPlainClick(open: () => void) {
    return (event: React.MouseEvent) => {
        if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();
        open();
    };
}

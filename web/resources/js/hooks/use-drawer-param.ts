import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

type DrawerParam<T> = {
    openId: number | null;
    open: (id: number) => void;
    close: () => void;
    drawer: { open: boolean; data: T | null };
};

const readQuery = (): Record<string, string> =>
    typeof window === 'undefined'
        ? {}
        : Object.fromEntries(new URLSearchParams(window.location.search));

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
    const raw = readQuery()[name];
    const openId = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;

    const visit = (query: Record<string, string | number>, replace = false) =>
        router.get(window.location.pathname, query, {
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

    // A stale `selected` from a previously opened id must not flash.
    const data =
        selected != null && idOf(selected) === openId ? selected : null;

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

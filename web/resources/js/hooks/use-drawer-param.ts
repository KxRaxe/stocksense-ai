import { router } from '@inertiajs/react';
import { useEffect } from 'react';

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
) {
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

    useEffect(() => {
        if (openId !== null && selected === undefined) {
            open(openId);
        }
        // Once, on mount.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (openId !== null && selected === null) {
            close(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openId, selected]);

    // A stale `selected` from a previously opened id must not flash.
    const data = selected?.product.id === openId ? selected : null;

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

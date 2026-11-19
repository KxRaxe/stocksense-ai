import { router } from '@inertiajs/react';
import { useEffect } from 'react';

const readQuery = (): Record<string, string> =>
    typeof window === 'undefined'
        ? {}
        : Object.fromEntries(new URLSearchParams(window.location.search));

/**
 * A detail drawer that lives in the URL (`?name=<id>`), so a deep link, the
 * back button and a reload all work. Opening and closing reload only the
 * `selected` prop. `loaded` says the page already has that prop; if the page
 * opens on a deep link without it, it is fetched once.
 */
export function useDrawerParam(name: string, loaded = true) {
    const raw = readQuery()[name];
    const openId = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;

    const visit = (query: Record<string, string | number>) =>
        router.get(window.location.pathname, query, {
            only: ['selected'],
            preserveState: true,
            preserveScroll: true,
        });

    const open = (id: number) => visit({ ...readQuery(), [name]: id });

    const close = () => {
        const { [name]: _closed, ...rest } = readQuery();
        visit(rest);
    };

    useEffect(() => {
        if (openId !== null && !loaded) {
            open(openId);
        }
        // Once, on mount.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { openId, open, close };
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

import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { mainNavItems } from '@/components/main-nav-items';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { useCan } from '@/hooks/use-can';
import { useIsMac } from '@/hooks/use-is-mac';
import { visibleNavItems } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import type { NavItem } from '@/types';

export default function CommandSearch() {
    const can = useCan();
    const isMac = useIsMac();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);

    useEffect(() => {
        const onKeyDown = (e: globalThis.KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen(true);
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const needle = query.trim().toLowerCase();
    const results = visibleNavItems(mainNavItems, can).filter((item) =>
        item.title.toLowerCase().includes(needle),
    );

    const onOpenChange = (next: boolean) => {
        setOpen(next);
        if (next) {
            setQuery('');
            setActive(0);
        }
    };

    const go = (item: NavItem) => {
        setOpen(false);
        router.visit(item.href);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (results.length === 0) {
                return;
            }
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive((active + step + results.length) % results.length);
        } else if (
            e.key === 'Enter' &&
            !e.nativeEvent.isComposing &&
            results[active]
        ) {
            e.preventDefault();
            go(results[active]);
        }
    };

    return (
        <>
            <button
                type="button"
                data-test="command-search-trigger"
                aria-label="Search"
                title="Search"
                onClick={() => onOpenChange(true)}
                className="flex h-9 w-full items-center gap-2 rounded-md bg-sidebar-accent px-2.5 text-sm text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 hover:text-sidebar-accent-foreground focus-visible:ring-2"
            >
                <Search className="size-4 shrink-0" />
                <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">
                    Search…
                </span>
                <kbd className="font-sans text-xs group-data-[collapsible=icon]:hidden">
                    {isMac ? '⌘K' : 'Ctrl K'}
                </kbd>
            </button>

            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="gap-3 p-3 sm:max-w-md">
                    <DialogTitle className="sr-only">Search</DialogTitle>
                    <DialogDescription className="sr-only">
                        Jump to a page. Use the arrow keys and Enter.
                    </DialogDescription>
                    <input
                        role="combobox"
                        aria-expanded="true"
                        aria-controls="command-search-list"
                        aria-activedescendant={
                            results[active]
                                ? `command-search-${active}`
                                : undefined
                        }
                        aria-label="Search pages"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActive(0);
                        }}
                        onKeyDown={onKeyDown}
                        placeholder="Search pages…"
                        className="h-9 w-full rounded-md border bg-transparent px-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <div
                        id="command-search-list"
                        role="listbox"
                        aria-label="Pages"
                        className="max-h-72 overflow-y-auto"
                    >
                        {results.map((item, i) => (
                            <div
                                key={item.title}
                                id={`command-search-${i}`}
                                role="option"
                                aria-selected={i === active}
                                onClick={() => go(item)}
                                onMouseMove={() => setActive(i)}
                                className={cn(
                                    'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm',
                                    i === active &&
                                        'bg-accent text-accent-foreground',
                                )}
                            >
                                {item.icon && (
                                    <item.icon className="size-4 shrink-0" />
                                )}
                                {item.title}
                            </div>
                        ))}
                    </div>
                    {results.length === 0 && (
                        <p className="px-3 py-2 text-sm text-muted-foreground">
                            No matches
                        </p>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

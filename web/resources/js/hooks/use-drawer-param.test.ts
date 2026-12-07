import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDrawerParam } from '@/hooks/use-drawer-param';

const get = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/react', () => ({
    router: { get },
    usePage: () => ({
        url: window.location.pathname + window.location.search,
    }),
}));

const sel = (id: number) => ({ product: { id } });
const opts = { only: ['selected'], preserveState: true, preserveScroll: true };

describe('useDrawerParam', () => {
    beforeEach(() => {
        get.mockClear();
        window.history.replaceState({}, '', '/products?search=nails');
    });

    it('reads the id from the URL', () => {
        window.history.replaceState({}, '', '/products?product=7');
        const { result } = renderHook(() =>
            useDrawerParam('product', undefined),
        );

        expect(result.current.openId).toBe(7);
    });

    it('is closed without the param', () => {
        const { result } = renderHook(() =>
            useDrawerParam('product', undefined),
        );

        expect(result.current.openId).toBeNull();
    });

    it('open keeps the other params and reloads only selected', () => {
        const { result } = renderHook(() =>
            useDrawerParam('product', undefined),
        );

        act(() => result.current.open(5));

        expect(get).toHaveBeenCalledWith(
            '/products',
            { search: 'nails', product: 5 },
            expect.objectContaining(opts),
        );
    });

    it('close drops the param and keeps the rest', () => {
        window.history.replaceState({}, '', '/products?search=nails&product=5');
        const { result } = renderHook(() =>
            useDrawerParam('product', undefined),
        );

        act(() => result.current.close());

        expect(get).toHaveBeenCalledWith(
            '/products',
            { search: 'nails' },
            expect.objectContaining(opts),
        );
    });

    it('fetches selected once on a deep link that arrived without it', () => {
        window.history.replaceState({}, '', '/products?product=5');
        renderHook(() => useDrawerParam('product', undefined));

        expect(get).toHaveBeenCalledTimes(1);
        expect(get).toHaveBeenCalledWith(
            '/products',
            { product: 5 },
            expect.objectContaining(opts),
        );
    });

    it('does not refetch when selected is already there', () => {
        window.history.replaceState({}, '', '/products?product=5');
        renderHook(() => useDrawerParam('product', sel(5)));

        expect(get).not.toHaveBeenCalled();
    });

    it('stays closed and drops the param when selected comes back null', () => {
        window.history.replaceState({}, '', '/products?product=999');
        const { result } = renderHook(() => useDrawerParam('product', null));

        expect(result.current.drawer.open).toBe(false);
        expect(get).toHaveBeenCalledTimes(1);
        expect(get).toHaveBeenCalledWith(
            '/products',
            {},
            expect.objectContaining({ ...opts, replace: true }),
        );
    });

    it('is open with no data (loading) while selected is not fetched', () => {
        window.history.replaceState({}, '', '/products?product=5');
        const { result } = renderHook(() =>
            useDrawerParam('product', undefined),
        );

        expect(result.current.drawer).toEqual({ open: true, data: null });
    });

    it('hands over the data once it matches the open id', () => {
        window.history.replaceState({}, '', '/products?product=5');
        const { result } = renderHook(() => useDrawerParam('product', sel(5)));

        expect(result.current.drawer).toEqual({ open: true, data: sel(5) });
    });

    it('keeps showing the last data while the drawer closes', () => {
        window.history.replaceState({}, '', '/products?product=5');
        const { result, rerender } = renderHook(() =>
            useDrawerParam('product', sel(5)),
        );

        expect(result.current.drawer.data).toEqual(sel(5));

        window.history.replaceState({}, '', '/products');
        rerender();

        expect(result.current.drawer).toEqual({ open: false, data: sel(5) });
    });

    it('matches selected by a custom idOf', () => {
        window.history.replaceState(
            {},
            '',
            '/recommendations?recommendation=9',
        );
        const row = { id: 9, product: { id: 1 } };
        const { result } = renderHook(() =>
            useDrawerParam('recommendation', row, (r) => r.id),
        );

        expect(result.current.drawer).toEqual({ open: true, data: row });
    });

    it('refetches once when selected goes missing for the same id', () => {
        window.history.replaceState({}, '', '/products?product=5');
        const { rerender } = renderHook(
            ({ selected }: { selected: ReturnType<typeof sel> | undefined }) =>
                useDrawerParam('product', selected),
            {
                initialProps: {
                    selected: sel(5) as ReturnType<typeof sel> | undefined,
                },
            },
        );

        expect(get).not.toHaveBeenCalled();

        rerender({ selected: undefined });
        rerender({ selected: undefined });

        expect(get).toHaveBeenCalledTimes(1);
        expect(get).toHaveBeenCalledWith(
            '/products',
            { product: 5 },
            expect.objectContaining(opts),
        );

        rerender({ selected: sel(5) });
        rerender({ selected: undefined });

        expect(get).toHaveBeenCalledTimes(2);
    });
});

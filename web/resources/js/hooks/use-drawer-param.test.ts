import { router } from '@inertiajs/react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDrawerParam } from '@/hooks/use-drawer-param';

vi.mock('@inertiajs/react', () => ({ router: { get: vi.fn() } }));

const opts = { only: ['selected'], preserveState: true, preserveScroll: true };

describe('useDrawerParam', () => {
    beforeEach(() => {
        vi.mocked(router.get).mockClear();
        window.history.replaceState({}, '', '/products?search=nails');
    });

    it('reads the id from the URL', () => {
        window.history.replaceState({}, '', '/products?product=7');
        const { result } = renderHook(() => useDrawerParam('product'));

        expect(result.current.openId).toBe(7);
    });

    it('is closed without the param', () => {
        const { result } = renderHook(() => useDrawerParam('product'));

        expect(result.current.openId).toBeNull();
    });

    it('open keeps the other params and reloads only selected', () => {
        const { result } = renderHook(() => useDrawerParam('product'));

        act(() => result.current.open(5));

        expect(router.get).toHaveBeenCalledWith(
            '/products',
            { search: 'nails', product: 5 },
            expect.objectContaining(opts),
        );
    });

    it('close drops the param and keeps the rest', () => {
        window.history.replaceState({}, '', '/products?search=nails&product=5');
        const { result } = renderHook(() => useDrawerParam('product'));

        act(() => result.current.close());

        expect(router.get).toHaveBeenCalledWith(
            '/products',
            { search: 'nails' },
            expect.objectContaining(opts),
        );
    });

    it('fetches selected once on a deep link that arrived without it', () => {
        window.history.replaceState({}, '', '/products?product=5');
        renderHook(() => useDrawerParam('product', false));

        expect(router.get).toHaveBeenCalledTimes(1);
        expect(router.get).toHaveBeenCalledWith(
            '/products',
            { product: 5 },
            expect.objectContaining(opts),
        );
    });

    it('does not refetch when selected is already there', () => {
        window.history.replaceState({}, '', '/products?product=5');
        renderHook(() => useDrawerParam('product', true));

        expect(router.get).not.toHaveBeenCalled();
    });
});

import { describe, expect, it } from 'vitest';
import { tabHref, withQuery } from '@/lib/utils';

describe('withQuery', () => {
    it('drops empty and null values', () => {
        expect(
            withQuery('/products', {
                status: 'archived',
                search: '',
                category: 3,
                x: null,
            }),
        ).toBe('/products?status=archived&category=3');
    });

    it('returns the bare url when nothing is left', () => {
        expect(withQuery('/products', { search: '' })).toBe('/products');
    });
});

describe('tabHref', () => {
    it('keeps search, category and import, sets the tab, and drops page and product', () => {
        const filters = {
            search: 'nails',
            category: 3,
            import: 7,
            status: 'active',
            page: 4,
            product: 9,
        };

        const href = tabHref('/products', filters, 'status', 'archived');
        const params = new URL(href, 'http://x').searchParams;

        expect(href).toBe(
            '/products?search=nails&category=3&import=7&status=archived',
        );
        expect(params.has('page')).toBe(false);
        expect(params.has('product')).toBe(false);
    });
});

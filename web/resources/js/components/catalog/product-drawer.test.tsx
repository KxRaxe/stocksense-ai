import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProductDrawer from '@/components/catalog/product-drawer';
import type { ProductDrawer as Data } from '@/types';

vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => (
        <a href={typeof href === 'string' ? href : href.url} {...rest}>
            {children}
        </a>
    ),
}));

const data = (manage: boolean): Data => ({
    product: {
        id: 5,
        sku: 'CEM-50',
        name: 'Cement 50kg',
        category_id: 1,
        category: 'Building',
        unit: 'bag',
        unit_cost: 4,
        unit_price: 9.5,
        lead_time_days: 7,
        moq: 1,
        pack_size: 1,
        reorder_point_override: 20,
        safety_stock_override: null,
        is_active: true,
    },
    stock: { on_hand: 3, on_order: 0, status: 'low' },
    can: { manage },
});

describe('ProductDrawer', () => {
    it('shows the name, SKU, price and status', () => {
        render(<ProductDrawer data={data(true)} open onClose={() => {}} />);

        expect(
            screen.getByRole('heading', { name: 'Cement 50kg' }),
        ).toBeTruthy();
        expect(screen.getByText('CEM-50')).toBeTruthy();
        expect(screen.getByText(/9\.50/)).toBeTruthy();
        expect(screen.getByText('Low stock')).toBeTruthy();
    });

    it('shows Edit only when the user can manage', () => {
        const { rerender } = render(
            <ProductDrawer data={data(true)} open onClose={() => {}} />,
        );
        expect(screen.getByRole('link', { name: 'Edit' })).toBeTruthy();

        rerender(<ProductDrawer data={data(false)} open onClose={() => {}} />);
        expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    });

    it('links the expand icon to the full page', () => {
        render(<ProductDrawer data={data(true)} open onClose={() => {}} />);

        expect(
            screen
                .getByRole('link', { name: 'Open full page' })
                .getAttribute('href'),
        ).toBe('/products/5');
    });

    it('calls onClose from the close button', () => {
        const onClose = vi.fn();
        render(<ProductDrawer data={data(true)} open onClose={onClose} />);

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalled();
    });

    it('shows a loading state until the data arrives', () => {
        render(<ProductDrawer data={null} open onClose={() => {}} />);

        expect(screen.getByText('Loading…')).toBeTruthy();
    });
});

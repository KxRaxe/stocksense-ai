import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CommandSearch from '@/components/command-search';
import { mainNavItems } from '@/components/main-nav-items';

const visit = vi.hoisted(() => vi.fn());
const permissions = vi.hoisted(() => ({ held: [] as string[] }));

vi.mock('@inertiajs/react', () => ({ router: { visit } }));
vi.mock('@/hooks/use-can', () => ({
    useCan: () => (permission: string) => permissions.held.includes(permission),
}));

describe('CommandSearch', () => {
    beforeEach(() => {
        visit.mockClear();
        permissions.held = ['inventory.view', 'catalog.view'];
    });

    it('opens with Control+k', async () => {
        render(<CommandSearch />);
        expect(screen.queryByRole('dialog')).toBeNull();

        await userEvent.keyboard('{Control>}k{/Control}');

        expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('filters the list as you type', async () => {
        render(<CommandSearch />);
        await userEvent.keyboard('{Control>}k{/Control}');
        await userEvent.type(screen.getByRole('combobox'), 'inv');

        const options = screen.getAllByRole('option');
        expect(options.map((o) => o.textContent)).toEqual(['Inventory']);
    });

    it('visits the active result on Enter', async () => {
        render(<CommandSearch />);
        await userEvent.keyboard('{Control>}k{/Control}');
        await userEvent.type(screen.getByRole('combobox'), 'inv{Enter}');

        const inventory = mainNavItems.find((i) => i.title === 'Inventory')!;
        expect(visit).toHaveBeenCalledWith(inventory.href);
    });

    it('never lists items the user lacks permission for', async () => {
        render(<CommandSearch />);
        await userEvent.keyboard('{Control>}k{/Control}');

        const titles = screen.getAllByRole('option').map((o) => o.textContent);
        expect(titles).toContain('Inventory');
        expect(titles).not.toContain('Users');
        expect(titles).not.toContain('Audit log');
    });
});

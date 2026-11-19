import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Heading, { PageBreadcrumbsContext } from '@/components/heading';

vi.mock('@inertiajs/react', () => ({
    Link: ({
        href,
        children,
        ...rest
    }: {
        href: string;
        children: ReactNode;
    }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));

const two = [
    { title: 'Products', href: '/products' },
    { title: 'Widget', href: '/products/1' },
];

describe('Heading', () => {
    it('renders breadcrumbs when there is more than one crumb', () => {
        render(<Heading title="Widget" breadcrumbs={two} />);

        expect(
            screen.getByRole('navigation', { name: 'breadcrumb' }),
        ).toBeTruthy();
    });

    it('hides breadcrumbs for a single crumb', () => {
        render(<Heading title="Products" breadcrumbs={[two[0]]} />);

        expect(
            screen.queryByRole('navigation', { name: 'breadcrumb' }),
        ).toBeNull();
    });

    it('reads breadcrumbs from context when no prop is given', () => {
        render(
            <PageBreadcrumbsContext.Provider value={two}>
                <Heading title="Widget" />
            </PageBreadcrumbsContext.Provider>,
        );

        expect(
            screen.getByRole('navigation', { name: 'breadcrumb' }),
        ).toBeTruthy();
    });

    it('renders actions', () => {
        render(<Heading title="Products" actions={<button>Add</button>} />);

        expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
    });

    it('renders the title as an h1 with its description', () => {
        render(<Heading title="Products" description="All of them" />);

        expect(
            screen.getByRole('heading', { level: 1, name: 'Products' }),
        ).toBeTruthy();
        expect(screen.getByText('All of them')).toBeTruthy();
    });
});

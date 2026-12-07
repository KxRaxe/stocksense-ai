import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RecommendationsIndex from '@/pages/recommendations/index';
import { makeRecommendation, noFilters } from '@/test/replenishment';
import type { RecommendationsProps } from '@/types';

const inertia = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn() }));

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Form: ({ children }: { children: (state: object) => ReactNode }) => (
        <form>{children({ processing: false, errors: {} })}</form>
    ),
    router: { post: inertia.post, get: inertia.get },
    usePage: () => ({
        url: window.location.pathname + window.location.search,
    }),
    Link: ({
        href,
        children,
        ...rest
    }: {
        href: string | { url: string };
        children: ReactNode;
    }) => (
        <a href={typeof href === 'string' ? href : href.url} {...rest}>
            {children}
        </a>
    ),
}));

const forecast = {
    id: 3,
    granularity: 'week' as const,
    finished_at: '2026-10-01T08:00:00+08:00',
    age_days: 4,
    stale: false,
};

function props(
    changes: Partial<RecommendationsProps> = {},
): RecommendationsProps {
    const rows = [
        makeRecommendation({ id: 1 }),
        makeRecommendation({
            id: 2,
            risk: 'low',
            risk_label: 'Low',
            product: {
                ...makeRecommendation().product,
                id: 14,
                name: 'Cement',
                sku: 'HW-2',
            },
        }),
    ];

    return {
        recommendations: {
            data: rows,
            current_page: 1,
            last_page: 1,
            from: 1,
            to: 2,
            total: 2,
            prev_page_url: null,
            next_page_url: null,
        },
        counts: { critical: 1, low: 1, watch: 0, overstock: 0, ordered: 0 },
        filters: noFilters,
        categories: [{ id: 1, name: 'Hardware' }],
        forecast,
        can: { decide: true },
        ...changes,
    };
}

const empty = {
    data: [],
    current_page: 1,
    last_page: 1,
    from: null,
    to: null,
    total: 0,
    prev_page_url: null,
    next_page_url: null,
};

describe('Recommendations page', () => {
    beforeEach(() => window.history.replaceState({}, '', '/recommendations'));
    afterEach(() => vi.clearAllMocks());

    it('says there is nothing to go on before the first forecast, and where to get one', () => {
        render(
            <RecommendationsIndex
                {...props({ forecast: null, recommendations: empty })}
            />,
        );

        expect(screen.getByTestId('no-forecast').textContent).toContain(
            'there is not one yet',
        );
        expect(
            screen
                .getByRole('link', { name: 'Go to Forecasts' })
                .getAttribute('href'),
        ).toBe('/forecasts');
        expect(screen.queryByTestId('recommendation-list')).toBeNull();
        expect(screen.queryByTestId('refresh-button')).toBeNull();
    });

    it('lists the recommendations as compact rows', () => {
        render(<RecommendationsIndex {...props()} />);

        const row = screen.getByTestId('recommendation-1');

        expect(row.tagName).toBe('TR');
        expect(row.textContent).toContain('Nails');
        expect(row.textContent).toContain('Critical');
        expect(row.textContent).toContain('130 pc');
        expect(row.textContent).toContain('Pending');
        expect(screen.getByTestId('recommendation-2')).toBeTruthy();
        expect(screen.getByText('Cement')).toBeTruthy();
        // The detail lives in the drawer, not the list.
        expect(screen.queryByTestId('explanation')).toBeNull();
        expect(screen.queryByTestId('accept-button')).toBeNull();
    });

    it('keeps the view and filters in a row link, so a new tab shows the same list', () => {
        render(
            <RecommendationsIndex
                {...props({
                    filters: {
                        view: 'overstock',
                        risk: '',
                        category: 1,
                        search: 'ce',
                    },
                })}
            />,
        );

        expect(
            screen.getByRole('link', { name: 'Cement' }).getAttribute('href'),
        ).toBe(
            '/recommendations?view=overstock&category=1&search=ce&recommendation=2',
        );
    });

    it('opens the drawer from a row, keeping the link meaningful', async () => {
        render(<RecommendationsIndex {...props()} />);

        const link = screen.getByRole('link', { name: 'Cement' });

        expect(link.getAttribute('href')).toBe(
            '/recommendations?view=todo&recommendation=2',
        );

        await userEvent.setup().click(link);

        expect(inertia.get).toHaveBeenCalledWith(
            '/recommendations',
            { recommendation: 2 },
            expect.objectContaining({ only: ['selected'] }),
        );
    });

    it('shows the reasoning and the decision buttons in the drawer', () => {
        window.history.replaceState(
            {},
            '',
            '/recommendations?recommendation=1',
        );
        render(
            <RecommendationsIndex
                {...props({ selected: makeRecommendation({ id: 1 }) })}
            />,
        );

        const drawer = screen.getByTestId('recommendation-drawer');

        expect(within(drawer).getByTestId('explanation').textContent).toContain(
            'Order 130 now',
        );
        expect(within(drawer).getByTestId('accept-button')).toBeTruthy();
    });

    it('lets a decider start a decision from the drawer', async () => {
        window.history.replaceState(
            {},
            '',
            '/recommendations?recommendation=1',
        );
        render(
            <RecommendationsIndex
                {...props({ selected: makeRecommendation({ id: 1 }) })}
            />,
        );

        await userEvent
            .setup()
            .click(
                within(screen.getByTestId('recommendation-drawer')).getByTestId(
                    'accept-button',
                ),
            );

        expect(screen.getByTestId('confirm-decision-button')).toBeTruthy();
    });

    it('has no decision buttons in the drawer for someone who cannot decide', () => {
        window.history.replaceState(
            {},
            '',
            '/recommendations?recommendation=1',
        );
        render(
            <RecommendationsIndex
                {...props({
                    can: { decide: false },
                    selected: makeRecommendation({ id: 1 }),
                })}
            />,
        );

        const drawer = screen.getByTestId('recommendation-drawer');

        expect(within(drawer).getByTestId('explanation')).toBeTruthy();
        expect(within(drawer).queryByTestId('accept-button')).toBeNull();
    });

    it('asks for the selected row once on a deep link', () => {
        window.history.replaceState(
            {},
            '',
            '/recommendations?recommendation=2',
        );
        render(<RecommendationsIndex {...props()} />);

        expect(inertia.get).toHaveBeenCalledWith(
            '/recommendations',
            { recommendation: 2 },
            expect.objectContaining({ only: ['selected'] }),
        );
    });

    it('says which forecast the advice is based on', () => {
        render(<RecommendationsIndex {...props()} />);

        expect(screen.getByTestId('forecast-basis').textContent).toBe(
            'Based on the weekly forecast made 4 days ago.',
        );
    });

    it('words the age of a forecast made today, or yesterday', () => {
        const { unmount } = render(
            <RecommendationsIndex
                {...props({ forecast: { ...forecast, age_days: 0 } })}
            />,
        );

        expect(screen.getByTestId('forecast-basis').textContent).toContain(
            'made today.',
        );

        unmount();
        render(
            <RecommendationsIndex
                {...props({
                    forecast: {
                        ...forecast,
                        age_days: 1,
                        granularity: 'month',
                    },
                })}
            />,
        );

        expect(screen.getByTestId('forecast-basis').textContent).toBe(
            'Based on the monthly forecast made 1 day ago.',
        );
    });

    it('warns when the forecast is getting old', () => {
        render(
            <RecommendationsIndex
                {...props({
                    forecast: { ...forecast, age_days: 20, stale: true },
                })}
            />,
        );

        const basis = screen.getByTestId('forecast-basis').textContent;

        expect(basis).toContain('made 20 days ago');
        expect(basis).toContain('getting old');
    });

    it('does not warn about a recent forecast', () => {
        render(<RecommendationsIndex {...props()} />);

        expect(screen.getByTestId('forecast-basis').textContent).not.toContain(
            'getting old',
        );
    });

    it.each([
        ['todo', 'Nothing needs ordering right now.'],
        [
            'overstock',
            'No product has more stock than it is likely to sell soon.',
        ],
        ['decided', 'Nothing has been decided yet.'],
    ] as const)('says so when the %s list is empty', (view, message) => {
        render(
            <RecommendationsIndex
                {...props({
                    recommendations: empty,
                    filters: { ...noFilters, view },
                })}
            />,
        );

        expect(screen.getByTestId('no-recommendations').textContent).toBe(
            message,
        );
    });

    it('says no products match when filters leave nothing', () => {
        render(
            <RecommendationsIndex
                {...props({
                    recommendations: empty,
                    filters: { ...noFilters, search: 'zzz' },
                })}
            />,
        );

        expect(screen.getByTestId('no-recommendations').textContent).toBe(
            'No products match.',
        );
    });

    it('lets a decider recalculate now', async () => {
        render(<RecommendationsIndex {...props()} />);

        await userEvent.setup().click(screen.getByTestId('refresh-button'));

        expect(inertia.post).toHaveBeenCalledWith(
            '/recommendations/refresh',
            {},
            { preserveScroll: true },
        );
    });

    it('is look-only for someone who cannot decide', () => {
        render(<RecommendationsIndex {...props({ can: { decide: false } })} />);

        expect(screen.queryByTestId('refresh-button')).toBeNull();
        expect(screen.queryByTestId('accept-button')).toBeNull();
        expect(screen.getByTestId('recommendation-1')).toBeTruthy();
    });

    it('links to each group, with the current one selected', () => {
        render(
            <RecommendationsIndex
                {...props({ filters: { ...noFilters, view: 'overstock' } })}
            />,
        );

        expect(screen.getByTestId('view-todo').getAttribute('href')).toBe(
            '/recommendations?view=todo',
        );
        expect(screen.getByTestId('view-decided').getAttribute('href')).toBe(
            '/recommendations?view=decided',
        );
        expect(
            screen.getByTestId('view-overstock').getAttribute('aria-selected'),
        ).toBe('true');
        expect(
            screen.getByTestId('view-todo').getAttribute('aria-selected'),
        ).toBe('false');
    });

    it('shows the counts as tiles that narrow the list', () => {
        render(
            <RecommendationsIndex
                {...props({
                    counts: {
                        critical: 3,
                        low: 12,
                        watch: 5,
                        overstock: 1204,
                        ordered: 7,
                    },
                })}
            />,
        );

        expect(screen.getByTestId('kpi-critical').textContent).toBe('3');
        expect(screen.getByTestId('kpi-low').textContent).toBe('12');
        expect(screen.getByTestId('kpi-watch').textContent).toBe('5');
        expect(screen.getByTestId('count-watch').getAttribute('href')).toBe(
            '/recommendations?risk=watch',
        );
        expect(screen.getByTestId('kpi-overstock').textContent).toBe('1,204');
        expect(screen.getByTestId('kpi-ordered').textContent).toBe('7');
        expect(screen.getByTestId('count-critical').getAttribute('href')).toBe(
            '/recommendations?risk=critical',
        );
        expect(screen.getByTestId('count-low').getAttribute('href')).toBe(
            '/recommendations?risk=low',
        );
        expect(screen.getByTestId('count-overstock').getAttribute('href')).toBe(
            '/recommendations?view=overstock',
        );
        expect(screen.getByTestId('count-ordered').getAttribute('href')).toBe(
            '/recommendations?view=decided',
        );
    });

    it('marks the tile the list is narrowed to', () => {
        const { unmount } = render(
            <RecommendationsIndex
                {...props({ filters: { ...noFilters, risk: 'low' } })}
            />,
        );

        expect(
            screen.getByTestId('count-low').getAttribute('aria-current'),
        ).toBe('true');
        expect(
            screen.getByTestId('count-critical').getAttribute('aria-current'),
        ).toBeNull();

        unmount();
        render(
            <RecommendationsIndex
                {...props({
                    filters: {
                        ...noFilters,
                        view: 'decided',
                        risk: 'critical',
                    },
                })}
            />,
        );

        expect(
            screen.getByTestId('count-ordered').getAttribute('aria-current'),
        ).toBe('true');
        expect(
            screen.getByTestId('count-critical').getAttribute('aria-current'),
        ).toBeNull();
    });

    it('explains how to read the numbers', () => {
        render(<RecommendationsIndex {...props()} />);

        expect(
            screen.getByText(
                /Reorder point is the stock level at which to order/,
            ),
        ).toBeTruthy();
    });
});

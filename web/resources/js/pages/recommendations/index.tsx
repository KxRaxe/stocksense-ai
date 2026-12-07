import { Head, Link, router } from '@inertiajs/react';
import { ClipboardCheck, RefreshCw, TriangleAlert } from 'lucide-react';
import Heading from '@/components/heading';
import LinkTabs from '@/components/link-tabs';
import Pagination from '@/components/pagination';
import RecommendationDrawer from '@/components/recommendations/recommendation-drawer';
import RecommendationFilters from '@/components/recommendations/recommendation-filters';
import RiskBadge from '@/components/recommendations/risk-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatTile } from '@/components/ui/stat-tile';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { openOnPlainClick, useDrawerParam } from '@/hooks/use-drawer-param';
import { formatNumber } from '@/lib/format';
import { riskStyles } from '@/lib/replenishment';
import { withQuery } from '@/lib/utils';
import { index as forecastsIndex } from '@/routes/forecasts';
import { index, refresh } from '@/routes/recommendations';
import type {
    ForecastBasis,
    RecommendationFilters as Filters,
    RecommendationsProps,
    RecommendationView,
} from '@/types';

const views: { key: RecommendationView; label: string }[] = [
    { key: 'todo', label: 'To decide' },
    { key: 'overstock', label: 'Overstock' },
    { key: 'decided', label: 'Decided' },
];

const emptyText: Record<RecommendationView, string> = {
    todo: 'Nothing needs ordering right now.',
    overstock: 'No product has more stock than it is likely to sell soon.',
    decided: 'Nothing has been decided yet.',
};

function Basis({ forecast }: { forecast: ForecastBasis }) {
    const age =
        forecast.age_days === null
            ? ''
            : forecast.age_days === 0
              ? ' today'
              : ` ${forecast.age_days} ${forecast.age_days === 1 ? 'day' : 'days'} ago`;

    return (
        <p
            className={`flex items-start gap-2 text-sm ${
                forecast.stale
                    ? 'rounded-lg border bg-low p-3 text-low-foreground'
                    : 'text-muted-foreground'
            }`}
            data-test="forecast-basis"
        >
            {forecast.stale && (
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            )}
            <span>
                Based on the{' '}
                {forecast.granularity === 'week' ? 'weekly' : 'monthly'}{' '}
                forecast made{age}.
                {forecast.stale &&
                    ' That is getting old, so the advice may be out of date: run a new forecast.'}
            </span>
        </p>
    );
}

function kpiCards(filters: Filters) {
    const risk = (key: 'critical' | 'low' | 'watch', label: string) => ({
        key,
        label,
        hint: riskStyles[key].meaning,
        href: index({ query: { risk: key } }).url,
        active: filters.view === 'todo' && filters.risk === key,
    });

    return [
        risk('critical', 'Critical'),
        risk('low', 'Low'),
        risk('watch', 'Watch'),
        {
            key: 'overstock' as const,
            label: 'Overstock',
            hint: riskStyles.overstock.meaning,
            href: index({ query: { view: 'overstock' } }).url,
            active: filters.view === 'overstock',
        },
        {
            key: 'ordered' as const,
            label: 'On order',
            hint: 'Accepted and waiting to arrive',
            href: index({ query: { view: 'decided' } }).url,
            active: filters.view === 'decided',
        },
    ];
}

function hasFilter(filters: Filters): boolean {
    return (
        filters.risk !== '' ||
        filters.category !== null ||
        filters.search !== ''
    );
}

export default function RecommendationsIndex({
    recommendations,
    counts,
    filters,
    categories,
    forecast,
    selected,
    can,
}: RecommendationsProps) {
    const kpis = kpiCards(filters);
    const { open, close, drawer } = useDrawerParam(
        'recommendation',
        selected,
        (row) => row.id,
    );

    return (
        <>
            <Head title="Recommendations" />

            <div className="space-y-6">
                <Heading
                    title="Recommendations"
                    description="What to reorder, when, and why. These are suggestions: nothing is ordered for you, and every decision is recorded."
                    actions={
                        can.decide && forecast ? (
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.post(
                                        refresh.url(),
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                data-test="refresh-button"
                            >
                                <RefreshCw />
                                Recalculate
                            </Button>
                        ) : undefined
                    }
                />

                {forecast === null ? (
                    <div
                        className="space-y-2 rounded-lg border bg-card p-8 text-center"
                        data-test="no-forecast"
                    >
                        <ClipboardCheck className="mx-auto size-8 text-muted-foreground" />
                        <p className="font-medium">
                            There are no recommendations yet.
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Recommendations are worked out from the sales
                            forecast, and there is not one yet.{' '}
                            <Link
                                href={forecastsIndex()}
                                className="underline underline-offset-4"
                            >
                                Go to Forecasts
                            </Link>
                            .
                        </p>
                    </div>
                ) : (
                    <>
                        <Basis forecast={forecast} />

                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                            {kpis.map((kpi) => (
                                <Link
                                    key={kpi.key}
                                    href={kpi.href}
                                    preserveScroll
                                    title={kpi.hint}
                                    aria-current={
                                        kpi.active ? 'true' : undefined
                                    }
                                    data-test={`count-${kpi.key}`}
                                >
                                    <StatTile
                                        label={kpi.label}
                                        value={formatNumber(counts[kpi.key])}
                                        testId={`kpi-${kpi.key}`}
                                        className={
                                            kpi.active
                                                ? 'border-foreground/40'
                                                : 'hover:bg-accent/20'
                                        }
                                    />
                                </Link>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <LinkTabs
                                label="Show"
                                testPrefix="view"
                                current={filters.view}
                                tabs={views.map((view) => ({
                                    ...view,
                                    href: index({ query: { view: view.key } })
                                        .url,
                                }))}
                            />
                        </div>

                        <RecommendationFilters
                            url={index().url}
                            filters={filters}
                            categories={categories}
                        />

                        {recommendations.data.length === 0 ? (
                            <p
                                className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground"
                                data-test="no-recommendations"
                            >
                                {hasFilter(filters)
                                    ? 'No products match.'
                                    : emptyText[filters.view]}
                            </p>
                        ) : (
                            <div
                                className="rounded-lg border bg-card"
                                data-test="recommendation-list"
                            >
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="pl-4">
                                                Product
                                            </TableHead>
                                            <TableHead>Risk</TableHead>
                                            <TableHead className="text-right">
                                                Suggested
                                            </TableHead>
                                            <TableHead className="pr-4">
                                                Status
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recommendations.data.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                data-test={`recommendation-${row.id}`}
                                            >
                                                <TableCell className="pl-4 font-medium">
                                                    <Link
                                                        href={withQuery(
                                                            index().url,
                                                            {
                                                                view: filters.view,
                                                                risk: filters.risk,
                                                                category:
                                                                    filters.category,
                                                                search: filters.search,
                                                                recommendation:
                                                                    row.id,
                                                            },
                                                        )}
                                                        onClick={openOnPlainClick(
                                                            () => open(row.id),
                                                        )}
                                                        className="underline-offset-4 hover:underline"
                                                    >
                                                        {row.product.name}
                                                    </Link>
                                                    <div className="font-mono text-xs font-normal text-muted-foreground">
                                                        {row.product.sku}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <RiskBadge
                                                        risk={row.risk}
                                                        label={row.risk_label}
                                                    />
                                                </TableCell>
                                                <TableCell
                                                    className="text-right tabular-nums"
                                                    data-test="suggested-qty"
                                                >
                                                    {formatNumber(
                                                        row.final_qty ??
                                                            row.recommended_qty,
                                                    )}{' '}
                                                    {row.product.unit}
                                                </TableCell>
                                                <TableCell className="pr-4">
                                                    <Badge
                                                        variant="secondary"
                                                        data-test="status-badge"
                                                    >
                                                        {row.status_label}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        <Pagination paginator={recommendations} />

                        <p className="text-sm text-muted-foreground">
                            Reorder point is the stock level at which to order,
                            allowing for sales while the order arrives and a
                            safety margin for the service level of the category.
                            Quantities count what is already on order. Overstock
                            is for information only.
                        </p>
                    </>
                )}
            </div>

            <RecommendationDrawer
                data={drawer.data}
                open={drawer.open}
                canDecide={can.decide}
                onClose={close}
            />
        </>
    );
}

RecommendationsIndex.layout = {
    breadcrumbs: [{ title: 'Recommendations', href: index() }],
};

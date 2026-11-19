import { Head, Link } from '@inertiajs/react';
import ProductDrawer from '@/components/catalog/product-drawer';
import ListFilters from '@/components/catalog/list-filters';
import StockStatusBadge from '@/components/catalog/stock-status-badge';
import Heading from '@/components/heading';
import LinkTabs from '@/components/link-tabs';
import Pagination from '@/components/pagination';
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
import { formatMoney, formatNumber } from '@/lib/format';
import { tabHref } from '@/lib/utils';
import { index } from '@/routes/inventory';
import { show } from '@/routes/products';
import type {
    InventoryStats,
    Option,
    Paginated,
    ProductDrawer as DrawerData,
    StockRow,
} from '@/types';

type Props = {
    products: Paginated<StockRow>;
    filters: { search: string; category: number | null; stock: string };
    categories: Option[];
    stats: InventoryStats;
    selected?: DrawerData | null;
};

const stockTabs = [
    { key: 'all', label: 'All' },
    { key: 'out_of_stock', label: 'Out of stock' },
    { key: 'low', label: 'Low stock' },
    { key: 'ok', label: 'In stock' },
];

export default function InventoryIndex({
    products,
    filters,
    categories,
    stats,
    selected,
}: Props) {
    const { openId, open, close } = useDrawerParam(
        'product',
        selected !== undefined,
    );
    // A stale `selected` from a previously opened product must not flash.
    const drawerData = selected?.product.id === openId ? selected : null;

    return (
        <>
            <Head title="Inventory" />

            <div className="space-y-6">
                <Heading
                    title="Inventory"
                    description="What is on hand for every active product. Open a product to record a delivery or a stock count."
                />

                <div className="grid gap-3 sm:grid-cols-3">
                    <StatTile
                        label="Inventory value"
                        value={formatMoney(stats.value)}
                        testId="kpi-value"
                    />
                    <StatTile
                        label="Need restocking"
                        value={formatNumber(stats.at_risk)}
                        testId="kpi-at-risk"
                    />
                    <StatTile
                        label="On order"
                        value={formatNumber(stats.on_order)}
                        testId="kpi-on-order"
                    />
                </div>

                <LinkTabs
                    label="Stock level"
                    testPrefix="stock-tab"
                    current={filters.stock}
                    tabs={stockTabs.map((tab) => ({
                        ...tab,
                        href: tabHref(index().url, filters, 'stock', tab.key),
                    }))}
                />

                <ListFilters
                    url={index().url}
                    filters={filters}
                    categories={categories}
                />

                <div className="rounded-lg border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Product</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">
                                    On hand
                                </TableHead>
                                <TableHead className="text-right">
                                    On order
                                </TableHead>
                                <TableHead className="text-right">
                                    Reorder point
                                </TableHead>
                                <TableHead className="text-right">
                                    Lead time
                                </TableHead>
                                <TableHead className="pr-4">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="p-6 text-center text-muted-foreground"
                                    >
                                        No products match.
                                    </TableCell>
                                </TableRow>
                            )}
                            {products.data.map((product) => (
                                <TableRow
                                    key={product.id}
                                    data-test={`stock-row-${product.id}`}
                                >
                                    <TableCell className="pl-4">
                                        <Link
                                            href={show(product.id)}
                                            onClick={openOnPlainClick(() =>
                                                open(product.id),
                                            )}
                                            className="font-medium underline-offset-4 hover:underline"
                                        >
                                            {product.name}
                                        </Link>
                                        <div className="font-mono text-xs text-muted-foreground">
                                            {product.sku}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {product.category}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        {formatNumber(product.on_hand)}{' '}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            {product.unit}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {formatNumber(product.on_order)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {product.reorder_point === null
                                            ? '-'
                                            : formatNumber(
                                                  product.reorder_point,
                                              )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {product.lead_time_days} days
                                    </TableCell>
                                    <TableCell className="pr-4">
                                        <StockStatusBadge
                                            status={product.status}
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <Pagination paginator={products} />
            </div>

            <ProductDrawer
                data={drawerData}
                open={openId !== null}
                onClose={close}
            />
        </>
    );
}

InventoryIndex.layout = {
    breadcrumbs: [{ title: 'Inventory', href: index() }],
};

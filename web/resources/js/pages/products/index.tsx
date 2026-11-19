import { Head, Link } from '@inertiajs/react';
import { FileUp, Plus, X } from 'lucide-react';
import ProductDrawer from '@/components/catalog/product-drawer';
import ListFilters from '@/components/catalog/list-filters';
import Heading from '@/components/heading';
import LinkTabs from '@/components/link-tabs';
import Pagination from '@/components/pagination';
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
import { formatMoney, formatNumber } from '@/lib/format';
import { tabHref } from '@/lib/utils';
import { create, index, show } from '@/routes/products';
import { create as importCreate } from '@/routes/products/imports';
import type {
    Option,
    Paginated,
    ProductDrawer as DrawerData,
    ProductRow,
    ProductStats,
} from '@/types';

type Props = {
    products: Paginated<ProductRow>;
    filters: {
        search: string;
        category: number | null;
        status: string;
        import: number | null;
    };
    categories: Option[];
    stats: ProductStats;
    selected?: DrawerData | null;
    can: { manage: boolean };
};

const statusTabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'archived', label: 'Archived' },
];

export default function ProductsIndex({
    products,
    filters,
    categories,
    stats,
    selected,
    can,
}: Props) {
    const { openId, open, close } = useDrawerParam(
        'product',
        selected !== undefined,
    );
    // A stale `selected` from a previously opened product must not flash.
    const drawerData = selected?.product.id === openId ? selected : null;

    return (
        <>
            <Head title="Products" />

            <div className="space-y-6">
                <Heading
                    title="Products"
                    description="Everything you sell. Open a product to see its stock history."
                    actions={
                        can.manage ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outline"
                                    asChild
                                    data-test="import-products-button"
                                >
                                    <Link href={importCreate()}>
                                        <FileUp />
                                        Import from a file
                                    </Link>
                                </Button>
                                <Button asChild data-test="new-product-button">
                                    <Link href={create()}>
                                        <Plus />
                                        New product
                                    </Link>
                                </Button>
                            </div>
                        ) : undefined
                    }
                />

                <div className="grid gap-3 sm:grid-cols-3">
                    <StatTile
                        label="Active products"
                        value={formatNumber(stats.active)}
                        testId="kpi-active"
                    />
                    <StatTile
                        label="Archived"
                        value={formatNumber(stats.archived)}
                        testId="kpi-archived"
                    />
                    <StatTile
                        label="Categories"
                        value={formatNumber(stats.categories)}
                        testId="kpi-categories"
                    />
                </div>

                <LinkTabs
                    label="Status"
                    testPrefix="status-tab"
                    current={filters.status}
                    tabs={statusTabs.map((tab) => ({
                        ...tab,
                        href: tabHref(index().url, filters, 'status', tab.key),
                    }))}
                />

                <ListFilters
                    url={index().url}
                    filters={filters}
                    categories={categories}
                />

                {filters.import !== null && (
                    <div className="flex items-center gap-2 text-sm">
                        <span className="rounded-md bg-muted px-2 py-1">
                            Showing products from import #{filters.import}
                        </span>
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={index()}>
                                <X />
                                Show all
                            </Link>
                        </Button>
                    </div>
                )}

                <div className="rounded-lg border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">SKU</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">
                                    Cost
                                </TableHead>
                                <TableHead className="text-right">
                                    Price
                                </TableHead>
                                <TableHead className="pr-4">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="p-6 text-center text-muted-foreground"
                                    >
                                        No products match.
                                    </TableCell>
                                </TableRow>
                            )}
                            {products.data.map((product) => (
                                <TableRow
                                    key={product.id}
                                    data-test={`product-row-${product.id}`}
                                >
                                    <TableCell className="pl-4 font-mono text-xs">
                                        {product.sku}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        <Link
                                            href={show(product.id)}
                                            onClick={openOnPlainClick(() =>
                                                open(product.id),
                                            )}
                                            className="underline-offset-4 hover:underline"
                                        >
                                            {product.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {product.category}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {formatMoney(product.unit_cost)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {formatMoney(product.unit_price)}
                                    </TableCell>
                                    <TableCell className="pr-4">
                                        {product.is_active ? (
                                            <Badge variant="outline">
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge variant="secondary">
                                                Archived
                                            </Badge>
                                        )}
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

ProductsIndex.layout = {
    breadcrumbs: [{ title: 'Products', href: index() }],
};

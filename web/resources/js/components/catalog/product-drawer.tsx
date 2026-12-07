import { Link } from '@inertiajs/react';
import { Expand, MoreHorizontal } from 'lucide-react';
import {
    RestockDialog,
    StockCountDialog,
} from '@/components/catalog/stock-dialogs';
import StockStatusBadge from '@/components/catalog/stock-status-badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney, formatNumber } from '@/lib/format';
import { edit, show } from '@/routes/products';
import type { ProductDrawer as Data } from '@/types';

type Props = { data: Data | null; open: boolean; onClose: () => void };

export default function ProductDrawer({ data, open, onClose }: Props) {
    const product = data?.product;

    return (
        <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
            <SheetContent
                side="right"
                className="w-full overflow-y-auto sm:max-w-[480px]"
                data-test="product-drawer"
            >
                <SheetHeader className="pr-12">
                    <SheetTitle className="text-2xl font-semibold">
                        {product ? product.name : 'Product'}
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                        Product details
                    </SheetDescription>
                </SheetHeader>

                {!data || !product ? (
                    <div className="space-y-3 px-4" aria-busy="true">
                        <p className="text-sm text-muted-foreground">
                            Loading…
                        </p>
                        <Skeleton className="h-6 w-2/3" />
                        <Skeleton className="h-6 w-full" />
                    </div>
                ) : (
                    <div className="space-y-6 px-4 pb-6">
                        <div className="flex flex-wrap items-center gap-2">
                            {data.can.adjust && product.is_active && (
                                <>
                                    <RestockDialog
                                        productId={product.id}
                                        productName={product.name}
                                        unit={product.unit}
                                        onHand={data.stock.on_hand}
                                    />
                                    <StockCountDialog
                                        productId={product.id}
                                        productName={product.name}
                                        unit={product.unit}
                                        onHand={data.stock.on_hand}
                                    />
                                </>
                            )}
                            {data.can.manage && (
                                <Button asChild>
                                    <Link href={edit(product.id)}>Edit</Link>
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                onClick={() => window.print()}
                            >
                                Print
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label="More actions"
                                    >
                                        <MoreHorizontal />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                    <DropdownMenuItem asChild>
                                        <Link href={show(product.id)}>
                                            Open full page
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Link
                                href={show(product.id)}
                                aria-label="Open full page"
                                className="ml-auto text-muted-foreground hover:text-foreground"
                            >
                                <Expand className="size-4" />
                            </Link>
                        </div>

                        <section>
                            <h3 className="mb-3 text-sm font-semibold">
                                Product info
                            </h3>
                            <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
                                <dt className="text-muted-foreground">SKU</dt>
                                <dd className="font-mono">{product.sku}</dd>
                                <dt className="text-muted-foreground">Price</dt>
                                <dd>{formatMoney(product.unit_price)}</dd>
                                <dt className="text-muted-foreground">Cost</dt>
                                <dd>{formatMoney(product.unit_cost)}</dd>
                                <dt className="text-muted-foreground">
                                    Category
                                </dt>
                                <dd>{product.category}</dd>
                                <dt className="text-muted-foreground">
                                    On hand
                                </dt>
                                <dd>
                                    {formatNumber(data.stock.on_hand)}{' '}
                                    {product.unit}
                                </dd>
                                <dt className="text-muted-foreground">
                                    On order
                                </dt>
                                <dd>{formatNumber(data.stock.on_order)}</dd>
                                <dt className="text-muted-foreground">
                                    Reorder point
                                </dt>
                                <dd>
                                    {product.reorder_point_override === null
                                        ? '-'
                                        : formatNumber(
                                              product.reorder_point_override,
                                          )}
                                </dd>
                                <dt className="text-muted-foreground">
                                    Status
                                </dt>
                                <dd>
                                    <StockStatusBadge
                                        status={data.stock.status}
                                    />
                                </dd>
                            </dl>
                        </section>
                        {/* ponytail: sales sparkline left out, its data is not in the drawer prop; add a `trend` series to `selected` to show one. */}
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}

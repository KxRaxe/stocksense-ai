import { Badge } from '@/components/ui/badge';
import type { StockStatus } from '@/types';

const statuses: Record<
    StockStatus,
    { label: string; variant: 'critical' | 'low' | 'ok' }
> = {
    out_of_stock: { label: 'Out of stock', variant: 'critical' },
    low: { label: 'Low stock', variant: 'low' },
    ok: { label: 'In stock', variant: 'ok' },
};

export default function StockStatusBadge({ status }: { status: StockStatus }) {
    const { label, variant } = statuses[status];

    return <Badge variant={variant}>{label}</Badge>;
}

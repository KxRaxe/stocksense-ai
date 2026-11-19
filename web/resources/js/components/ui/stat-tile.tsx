import { cn } from '@/lib/utils';

type Props = {
    label: string;
    value: string;
    hint?: string;
    testId?: string;
    className?: string;
};

/** A flat tile: a large value over a muted label. */
export function StatTile({ label, value, hint, testId, className }: Props) {
    return (
        <div
            data-slot="stat-tile"
            className={cn('rounded-lg border bg-card p-5', className)}
        >
            <div className="text-sm text-muted-foreground">{label}</div>
            <div
                data-test={testId}
                className="mt-1 text-2xl font-semibold tracking-tight tabular-nums"
            >
                {value}
            </div>
            {hint && (
                <div className="mt-1 text-xs text-muted-foreground">
                    {hint}
                </div>
            )}
        </div>
    );
}

import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = {
    label: string;
    /** The headline figure. */
    value: ReactNode;
    /** One or two lines under it. */
    children?: ReactNode;
    href?: InertiaLinkProps['href'];
    /** Colours the figure to draw the eye. */
    tone?: 'default' | 'good' | 'warning' | 'bad';
    testId: string;
};

// A toned figure sits on a risk fill with its paired foreground token.
const chip = 'rounded-md px-1.5';

const tones = {
    default: '',
    good: `${chip} bg-ok text-ok-foreground`,
    warning: `${chip} bg-low text-low-foreground`,
    bad: `${chip} bg-critical text-critical-foreground`,
};

/** One headline figure with a little context. A link when there is somewhere to look closer. */
export default function KpiCard({
    label,
    value,
    children,
    href,
    tone = 'default',
    testId,
}: Props) {
    const content = (
        <>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1">
                <span
                    className={cn(
                        'inline-block text-2xl font-semibold tracking-tight tabular-nums',
                        tones[tone],
                    )}
                    data-test="kpi-value"
                    data-tone={tone}
                >
                    {value}
                </span>
            </p>
            {children && (
                <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    {children}
                </div>
            )}
        </>
    );

    const className = 'block rounded-lg border bg-card p-5';

    return href ? (
        <Link
            href={href}
            className={cn(className, 'hover:bg-accent/20')}
            data-test={testId}
        >
            {content}
        </Link>
    ) : (
        <div className={className} data-test={testId}>
            {content}
        </div>
    );
}

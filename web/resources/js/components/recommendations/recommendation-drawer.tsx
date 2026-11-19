import RecommendationCard from '@/components/recommendations/recommendation-card';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import type { RecommendationRow } from '@/types';

type Props = {
    data: RecommendationRow | null;
    open: boolean;
    canDecide: boolean;
    onClose: () => void;
};

export default function RecommendationDrawer({
    data,
    open,
    canDecide,
    onClose,
}: Props) {
    return (
        <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
            <SheetContent
                side="right"
                className="w-full overflow-y-auto sm:max-w-[480px]"
                data-test="recommendation-drawer"
            >
                <SheetHeader className="pr-12">
                    <SheetTitle className="text-2xl font-semibold">
                        {data ? data.product.name : 'Recommendation'}
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                        Recommendation details
                    </SheetDescription>
                </SheetHeader>

                {!data ? (
                    <div className="space-y-3 px-4" aria-busy="true">
                        <p className="text-sm text-muted-foreground">
                            Loading…
                        </p>
                        <Skeleton className="h-6 w-2/3" />
                        <Skeleton className="h-6 w-full" />
                    </div>
                ) : (
                    <div className="px-4 pb-6">
                        <RecommendationCard row={data} canDecide={canDecide} />
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}

import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * Flips between light and dark. "System" (follow the device) is in
 * Settings → Appearance.
 */
export default function ThemeToggle({
    variant = 'icon',
}: {
    variant?: 'icon' | 'menu';
}) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const next = resolvedAppearance === 'dark' ? 'light' : 'dark';

    if (variant === 'menu') {
        return (
            <DropdownMenuItem
                className="cursor-pointer"
                onSelect={() => updateAppearance(next)}
                data-test="theme-toggle"
            >
                {next === 'dark' ? <Moon /> : <Sun />}
                Switch to {next} mode
            </DropdownMenuItem>
        );
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => updateAppearance(next)}
            aria-label={`Switch to ${next} mode`}
            title={`Switch to ${next} mode`}
            data-test="theme-toggle"
        >
            {next === 'dark' ? <Moon /> : <Sun />}
        </Button>
    );
}

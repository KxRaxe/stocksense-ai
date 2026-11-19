import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatTile } from '@/components/ui/stat-tile';

describe('StatTile', () => {
    it('shows the label and value under the given test id', () => {
        render(
            <StatTile
                label="Inventory value"
                value="$1.9M"
                testId="kpi-value"
            />,
        );

        expect(screen.getByText('Inventory value')).toBeTruthy();
        expect(screen.getByText('$1.9M')).toBeTruthy();
        expect(screen.getByTestId('kpi-value')).toBeTruthy();
    });

    it('shows the hint when given', () => {
        render(<StatTile label="Items" value="12" hint="3 low" />);

        expect(screen.getByText('3 low')).toBeTruthy();
    });
});

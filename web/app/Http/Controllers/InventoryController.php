<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Enums\StockStatus;
use App\Http\Controllers\Concerns\PresentsProductDrawer;
use App\Models\Category;
use App\Models\Product;
use App\Services\Inventory\LocationContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stock overview: what is on hand for every active product, with low-stock
 * flags. Needs `inventory.view`.
 */
class InventoryController extends Controller
{
    use PresentsProductDrawer;

    public function __construct(private readonly LocationContext $locations) {}

    public function index(Request $request): Response
    {
        $locationId = $this->locations->id();

        $stock = StockStatus::tryFrom((string) $request->query('stock'));

        $filters = [
            'search' => (string) $request->query('search', ''),
            'category' => $request->query('category') !== null ? (int) $request->query('category') : null,
            'stock' => $stock->value ?? 'all',
        ];

        $products = Product::query()
            ->withStockAt($locationId)
            ->with('category:id,name')
            ->where('products.is_active', true)
            ->search($filters['search'])
            ->when($filters['category'], fn ($query, int $category) => $query->where('products.category_id', $category))
            ->when($stock, fn ($query, StockStatus $status) => $query->inStockStatus($status, $locationId))
            ->orderBy('products.name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Product $product) => [
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'category' => $product->category->name,
                'unit' => $product->unit,
                'on_hand' => $product->stock_on_hand ?? 0,
                'on_order' => $product->stock_on_order ?? 0,
                'reorder_point' => $product->reorder_point_override,
                'lead_time_days' => $product->lead_time_days,
                'status' => StockStatus::for($product->stock_on_hand ?? 0, $product->reorder_point_override)->value,
            ]);

        return Inertia::render('inventory/index', [
            'products' => $products,
            'filters' => $filters,
            'categories' => Category::query()
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn (Category $category) => ['id' => $category->id, 'name' => $category->name])
                ->all(),
            'stats' => $this->stats($locationId),
            'can' => [
                'adjust' => $request->user()->hasPermissionTo(Permission::AdjustStock),
            ],
            'selected' => Inertia::optional(fn () => $this->selectedProductDrawer($request)),
        ]);
    }

    /**
     * Stock-wide figures for the active catalogue at a location; filters never touch them.
     *
     * @return array{value: float, at_risk: int, on_order: int}
     */
    private function stats(int $locationId): array
    {
        $totals = DB::table('inventory_levels')
            ->join('products', 'products.id', '=', 'inventory_levels.product_id')
            ->where('products.is_active', true)
            ->where('inventory_levels.location_id', $locationId)
            ->selectRaw('coalesce(sum(products.unit_cost * inventory_levels.on_hand), 0) as value, coalesce(sum(inventory_levels.on_order), 0) as on_order')
            ->first();

        // Out of stock or at/below the reorder point: one count, not one per status.
        $onHand = '(select coalesce(sum(on_hand), 0) from inventory_levels where inventory_levels.product_id = products.id and inventory_levels.location_id = ?)';
        $atRisk = Product::query()
            ->where('products.is_active', true)
            ->whereRaw("{$onHand} <= 0 or (products.reorder_point_override is not null and {$onHand} <= products.reorder_point_override)", [$locationId, $locationId])
            ->count();

        return [
            'value' => (float) $totals->value,
            'at_risk' => $atRisk,
            'on_order' => (int) $totals->on_order,
        ];
    }
}

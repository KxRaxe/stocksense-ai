<?php

namespace App\Http\Controllers\Concerns;

use App\Enums\Permission;
use App\Enums\StockStatus;
use App\Models\InventoryLevel;
use App\Models\Product;
use App\Models\User;
use App\Services\Inventory\LocationContext;
use Illuminate\Http\Request;

/**
 * Product data shared by the product page and the product detail drawer on the
 * products and inventory pages. The using controller must have a
 * `LocationContext $locations` property.
 *
 * @property-read LocationContext $locations
 */
trait PresentsProductDrawer
{
    /**
     * The `selected` prop: the product named by `?product=`, or null when it is
     * missing, unknown, or the user may not view the catalogue.
     *
     * @return array<string, mixed>|null
     */
    protected function selectedProductDrawer(Request $request): ?array
    {
        $user = $request->user();
        $id = $request->integer('product') ?: null;
        $product = $id && $user->hasPermissionTo(Permission::ViewCatalog)
            ? Product::query()->with('category:id,name')->find($id)
            : null;

        return $product ? $this->productDrawer($product, $user) : null;
    }

    /**
     * @return array{product: array<string, mixed>, stock: array{on_hand: int, on_order: int, status: string}, can: array{manage: bool, adjust: bool}}
     */
    protected function productDrawer(Product $product, User $user): array
    {
        return [
            'product' => $this->details($product),
            'stock' => $this->productStock($product),
            'can' => [
                'manage' => $user->hasPermissionTo(Permission::ManageCatalog),
                'adjust' => $user->hasPermissionTo(Permission::AdjustStock),
            ],
        ];
    }

    /**
     * Read-only: a product with no stock record yet simply has none on hand.
     *
     * @return array{on_hand: int, on_order: int, status: string}
     */
    protected function productStock(Product $product): array
    {
        $level = InventoryLevel::query()
            ->where('product_id', $product->id)
            ->where('location_id', $this->locations->id())
            ->first();
        $onHand = $level->on_hand ?? 0;

        return [
            'on_hand' => $onHand,
            'on_order' => $level->on_order ?? 0,
            'status' => StockStatus::for($onHand, $product->reorder_point_override)->value,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function details(Product $product): array
    {
        return [
            'id' => $product->id,
            'sku' => $product->sku,
            'name' => $product->name,
            'category_id' => $product->category_id,
            'category' => $product->category->name,
            'unit' => $product->unit,
            'unit_cost' => (float) $product->unit_cost,
            'unit_price' => (float) $product->unit_price,
            'lead_time_days' => $product->lead_time_days,
            'moq' => $product->moq,
            'pack_size' => $product->pack_size,
            'reorder_point_override' => $product->reorder_point_override,
            'safety_stock_override' => $product->safety_stock_override,
            'is_active' => $product->is_active,
        ];
    }
}

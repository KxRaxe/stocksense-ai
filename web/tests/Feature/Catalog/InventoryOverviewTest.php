<?php

use App\Enums\Permission;
use App\Enums\StockMovementType;
use App\Models\Category;
use App\Models\InventoryLevel;
use App\Models\Location;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\Inventory\StockService;
use Database\Seeders\RolesAndPermissionsSeeder;

beforeEach(function () {
    $this->seed(RolesAndPermissionsSeeder::class);

    $this->user = User::factory()->inventoryStaff()->create();
    $stock = app(StockService::class);

    // One product in each stock state.
    $this->none = Product::factory()->reorderAt(10)->create(['name' => 'A none']);                 // no stock record
    $this->low = Product::factory()->reorderAt(10)->create(['name' => 'B low']);
    $stock->openingStock($this->low, 5);
    $this->ok = Product::factory()->reorderAt(10)->create(['name' => 'C ok']);
    $stock->openingStock($this->ok, 50);
    $this->unset = Product::factory()->create(['name' => 'D unset']);                               // stock but no reorder point
    $stock->openingStock($this->unset, 2);
    $this->archived = Product::factory()->archived()->create(['name' => 'E archived']);
    $stock->openingStock($this->archived, 7);
});

/** The rows the overview returned, keyed by product name. */
function overview(array $query = []): array
{
    $response = test()->actingAs(test()->user)->get(route('inventory.index', $query));

    return collect($response->viewData('page')['props']['products']['data'])->keyBy('name')->all();
}

it('shows on hand, status and reorder details for active products', function () {
    $rows = overview();

    expect(array_keys($rows))->toBe(['A none', 'B low', 'C ok', 'D unset'])
        ->and($rows['A none'])->toMatchArray(['on_hand' => 0, 'status' => 'out_of_stock', 'reorder_point' => 10])
        ->and($rows['B low'])->toMatchArray(['on_hand' => 5, 'status' => 'low'])
        ->and($rows['C ok'])->toMatchArray(['on_hand' => 50, 'status' => 'ok'])
        ->and($rows['D unset'])->toMatchArray(['on_hand' => 2, 'status' => 'ok', 'reorder_point' => null]);
});

it('filters by stock status', function (string $stock, array $expected) {
    expect(array_keys(overview(['stock' => $stock])))->toBe($expected);
})->with([
    'out of stock' => ['out_of_stock', ['A none']],
    'low' => ['low', ['B low']],
    'in stock' => ['ok', ['C ok', 'D unset']],
    'unknown value shows everything' => ['bogus', ['A none', 'B low', 'C ok', 'D unset']],
]);

it('combines the stock filter with search and category', function () {
    $other = Category::factory()->create();
    $this->low->update(['category_id' => $other->id]);

    expect(array_keys(overview(['category' => $other->id])))->toBe(['B low'])
        ->and(array_keys(overview(['stock' => 'ok', 'search' => 'unset'])))->toBe(['D unset'])
        ->and(overview(['stock' => 'low', 'search' => 'ok']))->toBe([]);
});

it('counts only stock at the current location', function () {
    $branch = Location::create(['name' => 'Branch', 'code' => 'BR2']);
    app(StockService::class)->record($this->none, StockMovementType::Restock, 500, location: $branch);

    expect(overview()['A none'])->toMatchArray(['on_hand' => 0, 'status' => 'out_of_stock']);
});

it('lets every role open it', function (string $role) {
    $this->actingAs(User::factory()->{$role}()->create())
        ->get(route('inventory.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('inventory/index')->where('can.adjust', true));
})->with(['owner', 'manager', 'inventoryStaff']);

it('gives the inventory page stock stats, whatever the filters', function () {
    StockMovement::query()->delete();
    InventoryLevel::query()->delete();
    Product::query()->delete();

    $stock = app(StockService::class);
    $fine = Product::factory()->reorderAt(5)->create(['unit_cost' => '2.50']);
    $short = Product::factory()->reorderAt(5)->create(['unit_cost' => '1.00']);
    Product::factory()->archived()->create(['unit_cost' => '100.00']);
    $stock->openingStock($fine, 10);
    $stock->openingStock($short, 4);
    $stock->addOnOrder($short, 6);

    $assert = fn ($page) => $page->where('stats.value', 29)->where('stats.at_risk', 1)->where('stats.on_order', 6);

    $this->actingAs($this->user)->get(route('inventory.index'))->assertInertia($assert);
    $this->actingAs($this->user)->get(route('inventory.index', ['stock' => 'ok', 'search' => 'zzz']))->assertInertia($assert);
});

it('ignores stock held at another location in the stats', function () {
    StockMovement::query()->delete();
    InventoryLevel::query()->delete();
    Product::query()->delete();

    $branch = Location::create(['name' => 'Branch', 'code' => 'BR3']);
    $stock = app(StockService::class);
    $short = Product::factory()->reorderAt(5)->create(['unit_cost' => '1.00']);
    $stock->openingStock($short, 4);
    $stock->record($short, StockMovementType::Restock, 500, location: $branch);
    $stock->addOnOrder($short, 3);

    $this->actingAs($this->user)
        ->get(route('inventory.index'))
        ->assertInertia(fn ($page) => $page->where('stats.value', 4)->where('stats.at_risk', 1)->where('stats.on_order', 3));
});

it('shows zero stats on an empty catalogue', function () {
    StockMovement::query()->delete();
    InventoryLevel::query()->delete();
    Product::query()->delete();

    $this->actingAs($this->user)
        ->get(route('inventory.index'))
        ->assertInertia(fn ($page) => $page->where('stats.value', 0)->where('stats.at_risk', 0)->where('stats.on_order', 0));
});

describe('the product drawer prop', function () {
    it('is left out of a normal visit', function () {
        test()->actingAs(test()->user)
            ->get(route('inventory.index', ['product' => test()->low->id]))
            ->assertInertia(fn ($page) => $page->missing('selected'));
    });

    it('carries the product and its stock on a partial reload', function () {
        test()->actingAs(test()->user)
            ->get(route('inventory.index', ['product' => test()->low->id]))
            ->assertInertia(fn ($page) => $page->reloadOnly('selected', fn ($reload) => $reload
                ->where('selected.product.sku', test()->low->sku)
                ->where('selected.stock.on_hand', 5)
                ->where('selected.stock.status', 'low')
                ->where('selected.can.manage', false)
                ->where('selected.can.adjust', true)));
    });

    it('says the user cannot adjust stock without inventory.adjust', function () {
        $user = User::factory()->create();
        $user->givePermissionTo(Permission::ViewInventory, Permission::ViewCatalog);

        $this->actingAs($user)
            ->get(route('inventory.index', ['product' => test()->low->id]))
            ->assertInertia(fn ($page) => $page->reloadOnly('selected', fn ($reload) => $reload
                ->where('selected.can.adjust', false)));
    });

    it('is null for an unknown product, still a 200', function () {
        test()->actingAs(test()->user)
            ->get(route('inventory.index', ['product' => 999999]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->reloadOnly('selected', fn ($reload) => $reload->where('selected', null)));
    });

    it('is null without catalog.view', function () {
        $user = User::factory()->create();
        $user->givePermissionTo(Permission::ViewInventory);

        $this->actingAs($user)
            ->get(route('inventory.index', ['product' => test()->low->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->reloadOnly('selected', fn ($reload) => $reload->where('selected', null)));
    });
});

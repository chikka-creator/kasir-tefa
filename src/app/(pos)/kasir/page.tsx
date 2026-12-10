import React from "react";
import { PosMainScreen } from "@/components/pos/PosMainScreen";
import { getInventoryProducts, getBestSellerRanking } from "@/lib/inventory-data";

export const dynamic = "force-dynamic";

export default async function KasirPage() {
  const [products, salesRanking] = await Promise.all([
    getInventoryProducts(),
    getBestSellerRanking(),
  ]);

  // Bintang ⭐ tetap: top 3 dengan penjualan >= 30 bulan berjalan
  const bestSellerIds = Object.entries(salesRanking)
    .filter(([, qty]) => qty >= 30)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  const formattedProducts = products.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    item_type: p.item_type,
    selling_price: p.selling_price,
    cost_price: p.cost_price,
    stock_qty: p.stock_qty,
    unit: p.unit,
    category_name: p.category_name || "Lainnya",
  }));

  return (
    <PosMainScreen
      initialProducts={formattedProducts}
      bestSellerIds={bestSellerIds}
      salesRanking={salesRanking}
    />
  );
}

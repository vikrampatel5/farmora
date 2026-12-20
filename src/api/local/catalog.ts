import { categories, seedProducts, type SeedProduct } from '@/data/seed';
import type { Product, ProductVariant, StockStatus } from '../types';
import { legacyVariantId } from './db';

export const LOW_STOCK = 5;

function toVariants(p: SeedProduct, stock: Record<string, number>): ProductVariant[] {
  const ref = p.variants.find(([l]) => l === p.defaultVariant)?.[1] ?? p.variants[0]![1];
  return p.variants.map(([label, price]) => {
    const id = legacyVariantId(p.id, label);
    return {
      id,
      sku: `FRM-${String(p.id).padStart(3, '0')}-${label.toUpperCase().replace(/[^A-Z0-9]+/g, '')}`,
      label,
      price,
      mrp: Math.round((p.defaultMrp * price) / ref),
      stock: stock[id] ?? p.stock,
    };
  });
}

export function toProduct(p: SeedProduct, stock: Record<string, number>): Product {
  const variants = toVariants(p, stock);
  const inStock = variants.filter((v) => v.stock > 0);
  const pool = inStock.length ? inStock : variants;
  const cheapest = pool.reduce((a, b) => (b.price < a.price ? b : a));
  const total = inStock.reduce((s, v) => s + v.stock, 0);
  const stockStatus: StockStatus =
    total === 0 ? 'OUT_OF_STOCK' : inStock.every((v) => v.stock <= LOW_STOCK) ? 'LOW_STOCK' : 'IN_STOCK';
  const category = categories.find((c) => c.slug === p.category)!;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    localName: p.localName,
    searchTerms: p.searchTerms,
    categorySlug: category.slug,
    categoryName: category.name,
    badge: p.badge,
    description: p.description,
    image: p.image,
    imageAlt: p.imageAlt,
    origin: p.origin,
    storage: p.storage,
    featured: p.featured,
    defaultVariantId: legacyVariantId(p.id, p.defaultVariant),
    variants,
    stockStatus,
    fromPrice: cheapest.price,
    fromMrp: cheapest.mrp,
  };
}

export function allProducts(stock: Record<string, number>): Product[] {
  return seedProducts.map((p) => toProduct(p, stock));
}

export function findProduct(stock: Record<string, number>, idOrSlug: string | number): Product | undefined {
  const seed = seedProducts.find((p) => p.slug === idOrSlug || p.id === Number(idOrSlug));
  return seed ? toProduct(seed, stock) : undefined;
}

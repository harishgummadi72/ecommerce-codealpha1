import {
  PRODUCTS,
  type ProductCategory,
  type ProductOffer,
} from '../data/products.ts';

export interface SeedProduct {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  subtitle: string;
  description: string;
  pricePaise: number;
  mrpPaise: number;
  ratingTenths: number;
  reviewCount: number;
  offerTag: string;
  offers: ProductOffer[];
  highlights: string[];
  deliveryEta: string;
  warranty: string;
  stock: number;
  image: string;
  imageAlt: string;
  materials: string;
  finish: string;
  featured: boolean;
  specs: Array<{ label: string; value: string }>;
}

export const SEED_PRODUCTS: SeedProduct[] = PRODUCTS.map((p) => ({
  id: p.id,
  name: p.name,
  brand: p.brand,
  category: p.category,
  subtitle: p.subtitle,
  description: p.description,
  pricePaise: p.priceCents,
  mrpPaise: p.mrpCents,
  ratingTenths: p.ratingTenths,
  reviewCount: p.reviewCount,
  offerTag: p.offerTag,
  offers: p.offers,
  highlights: p.highlights,
  deliveryEta: p.deliveryEta,
  warranty: p.warranty,
  stock: p.stock,
  image: p.image,
  imageAlt: p.imageAlt,
  materials: p.materials,
  finish: p.finish,
  featured: p.featured,
  specs: p.specs,
}));

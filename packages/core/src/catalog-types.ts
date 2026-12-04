export type ModelArchetype =
  | "headphones"
  | "desk-lamp"
  | "smart-speaker"
  | "espresso-machine"
  | "chronograph-watch"
  | "ergonomic-chair";

export interface HotspotPin {
  id: string;
  label: string;
  detail: string;
  position: [number, number, number];
}

export interface MaterialFinish {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  metalness: number;
  roughness: number;
  priceDeltaCents: number;
  skuSuffix: string;
}

export interface Product3DConfig {
  archetype: ModelArchetype;
  glbUrl?: string | null;
  usdzUrl?: string | null;
  hotspots: HotspotPin[];
  finishes: MaterialFinish[];
  dimensionsCm: string;
  polyCount: string;
  dracoSizeMb: string;
}

export type ProductAudience = "mens" | "womens" | "unisex";

export interface ProductDTO {
  id: string;
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  audience?: ProductAudience;
  collectionTag?: string;
  isNewArrival?: boolean;
  hsCode: string;
  originCountry: string;
  weightGrams: number;
  priceUsdCents: number;
  compareAtUsdCents?: number | null;
  images: string[];
  tags: string[];
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  has3D: boolean;
  hasAR: boolean;
  isArchived?: boolean;
  threeD: Product3DConfig;
  stockByHub: Record<string, number>;
  updatedAt?: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt?: string;
}

export interface StoreMenuItemDTO {
  id: string;
  label: string;
  href: string;
  sortOrder: number;
  isVisible: boolean;
  openInNewTab: boolean;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  sku: string;
  finishId: string;
  finishName: string;
  finishColor: string;
  unitPriceUsdCents: number;
  quantity: number;
  weightGrams: number;
  hsCode: string;
  archetype: ModelArchetype;
}

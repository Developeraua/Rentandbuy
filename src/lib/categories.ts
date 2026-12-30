/**
 * Single source of truth for RENTANDBUY listing categories.
 * Adding a category = add one entry here.
 */
export type CategoryKey = "accommodation" | "hotel" | "property" | "product";

export const CATEGORIES: CategoryKey[] = ["accommodation", "hotel", "property", "product"];

export const isCategory = (c: any): c is CategoryKey => CATEGORIES.includes(c);

/** Categories whose uploads are NOT auto-deleted after 30 days. */
export const NEVER_EXPIRE_CATEGORIES: CategoryKey[] = ["hotel", "product"];

/** ID-number prefix per category, e.g. RAB-HTL-0001 */
export const CATEGORY_PREFIX: Record<CategoryKey, string> = {
  accommodation: "ACC",
  hotel: "HTL",
  property: "PROP",
  product: "PRD",
};

/** Fee setting key per category (products use their own lower fee). */
export function unlockFeeKeyFor(category: string) {
  return category === "product" ? "product_unlock_fee" : "unlock_fee";
}

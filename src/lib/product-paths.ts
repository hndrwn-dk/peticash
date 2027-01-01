// A SKU can contain any character, so it is always encoded before it goes into an address.
export const productApiPath = (sku: string) => `/api/products/${encodeURIComponent(sku)}`;
export const productEditPath = (sku: string) => `/products/${encodeURIComponent(sku)}/edit`;

// In client components, useParams returns the address segment still encoded
export function skuFromParam(param: string): string {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}

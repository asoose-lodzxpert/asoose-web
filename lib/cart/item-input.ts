import { productPrice, type DishCard, type MenuItem, type ProductCard, type StoreProduct, type StoreSummary } from "@/lib/api/catalog";
import type { CartItemInput, VendorRef } from "./guest-cart";

const vendorOf = (store: StoreSummary | null): VendorRef | null =>
  store ? { id: store.id, name: store.name, slug: store.slug } : null;

export function dishToCartItem(dish: DishCard): CartItemInput {
  return {
    type: "dish",
    id: dish.id,
    name: dish.name,
    image: dish.image,
    price: dish.price,
    store: vendorOf(dish.store),
  };
}

export function productToCartItem(product: ProductCard): CartItemInput {
  return {
    type: "product",
    id: product.id,
    name: product.name,
    image: product.image,
    price: productPrice(product),
    store: vendorOf(product.store),
  };
}

/** Items listed on a storefront page don't carry their store, so it's passed in. */
export function menuItemToCartItem(item: MenuItem, store: VendorRef): CartItemInput {
  return { type: "dish", id: item.id, name: item.name, image: item.image, price: item.price, store };
}

export function storeProductToCartItem(product: StoreProduct, store: VendorRef): CartItemInput {
  return {
    type: "product",
    id: product.id,
    name: product.name,
    image: product.image,
    price: productPrice(product),
    store,
  };
}

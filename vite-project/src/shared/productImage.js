export function useProductImageFallback(event) {
  const image = event.currentTarget;
  image.onerror = null;
  image.src = '/product-placeholder.svg';
}
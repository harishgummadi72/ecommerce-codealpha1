import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/products';
import {
  addToCart,
  calculateCartTotals,
  filterAndSortProducts,
  formatCurrency,
  formatRating,
  formatReviewCount,
  getDiscountPercent,
  getStockLabel,
  removeFromCart,
  updateCartQuantity,
  validateEmail,
} from './catalog';

test('filters products by category, brand, and case-insensitive search query', () => {
  const audioOnly = filterAndSortProducts(PRODUCTS, {
    category: 'Audio',
    query: '',
    sort: 'featured',
  });
  assert.equal(audioOnly.length, 9);
  assert.ok(audioOnly.every((p) => p.category === 'Audio'));

  const brandMatch = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: 'sennheiser',
    sort: 'featured',
  });
  assert.equal(brandMatch.length, 1);
  assert.equal(brandMatch[0].id, 'sennheiser-hd600');

  const lampMatch = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: 'SERPENTINE',
    sort: 'featured',
  });
  assert.equal(lampMatch.length, 1);
  assert.equal(lampMatch[0].id, 'solis-task-lamp');

  const noMatch = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: 'zzznomatch',
    sort: 'featured',
  });
  assert.equal(noMatch.length, 0);
});

test('sorts products by price, rating, and discount accurately', () => {
  const asc = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'price-asc',
  });
  assert.equal(asc[0].id, 'forma-screen-cleaning-kit');
  assert.equal(asc[asc.length - 1].id, 'mono-belt-turntable');

  const desc = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'price-desc',
  });
  assert.equal(desc[0].id, 'mono-belt-turntable');
  assert.equal(desc[desc.length - 1].id, 'forma-screen-cleaning-kit');

  const biggestDiscount = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'discount-desc',
  });
  assert.equal(
    getDiscountPercent(biggestDiscount[0].priceCents, biggestDiscount[0].mrpCents),
    50
  );
  assert.ok(
    getDiscountPercent(biggestDiscount[0].priceCents, biggestDiscount[0].mrpCents) >=
      getDiscountPercent(biggestDiscount[1].priceCents, biggestDiscount[1].mrpCents)
  );

  const topRated = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'top-rated',
  });
  assert.ok(topRated[0].ratingTenths >= topRated[topRated.length - 1].ratingTenths);
});

test('filters products by deal criteria (20%+ off, top rated, in stock)', () => {
  const bigDeals = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'featured',
    dealFilter: 'discount20',
  });
  assert.ok(bigDeals.length >= 10);
  assert.ok(
    bigDeals.every((p) => getDiscountPercent(p.priceCents, p.mrpCents) >= 20)
  );

  const topRated = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'featured',
    dealFilter: 'toprated',
  });
  assert.ok(topRated.every((p) => p.ratingTenths >= 47));

  const under1500 = filterAndSortProducts(PRODUCTS, {
    category: 'All',
    query: '',
    sort: 'featured',
    dealFilter: 'under1500',
  });
  assert.equal(under1500.length, 10);
  assert.ok(under1500.every((p) => p.priceCents <= 150000));
});

test('cart operations enforce stock limits and update totals accurately', () => {
  const turntable = PRODUCTS.find((p) => p.id === 'mono-belt-turntable')!;
  const valet = PRODUCTS.find((p) => p.id === 'atelier-desk-valet')!;

  // Adding under free shipping threshold (₹15,000) incurs ₹499 shipping
  let cart = addToCart([], valet, 1);
  let totals = calculateCartTotals(cart, PRODUCTS);
  assert.equal(totals.itemCount, 1);
  assert.equal(totals.subtotalCents, 950000);
  assert.equal(totals.shippingCents, 49900);
  assert.equal(totals.totalCents, 999900);
  assert.equal(totals.qualifiesForFreeShipping, false);
  assert.equal(totals.remainingForFreeShippingCents, 550000);

  // Adding beyond stock clamps to product stock (3)
  cart = addToCart(cart, turntable, 5);
  const turntableItem = cart.find((item) => item.productId === turntable.id)!;
  assert.equal(turntableItem.quantity, 3);

  totals = calculateCartTotals(cart, PRODUCTS);
  assert.equal(totals.itemCount, 4);
  assert.equal(totals.qualifiesForFreeShipping, true);
  assert.equal(totals.shippingCents, 0);
  assert.equal(totals.subtotalCents, 950000 + 6800000 * 3);
  assert.equal(totals.totalCents, totals.subtotalCents);

  // Updating quantity to 0 removes the item
  cart = updateCartQuantity(cart, valet.id, 0, valet.stock);
  assert.equal(cart.some((i) => i.productId === valet.id), false);

  // Removing turntable leaves empty cart with zero shipping
  cart = removeFromCart(cart, turntable.id);
  const emptyTotals = calculateCartTotals(cart, PRODUCTS);
  assert.equal(emptyTotals.itemCount, 0);
  assert.equal(emptyTotals.shippingCents, 0);
  assert.equal(emptyTotals.totalCents, 0);
});

test('formats currency, discounts, ratings, stock labels, and email validation cleanly', () => {
  assert.equal(formatCurrency(1890000), '₹18,900');
  assert.equal(formatCurrency(12500050), '₹1,25,000.50');
  assert.equal(getDiscountPercent(2499000, 4499000), 44);
  assert.equal(getDiscountPercent(1000, 0), 0);
  assert.equal(formatRating(48), '4.8');
  assert.equal(formatReviewCount(4820), '4,820');
  assert.equal(getStockLabel(0), 'Out of stock');
  assert.equal(getStockLabel(3), 'Only 3 left');
  assert.equal(getStockLabel(9), 'In stock');
  assert.equal(validateEmail('studio@forma.design'), true);
  assert.equal(validateEmail('invalid-email'), false);
});

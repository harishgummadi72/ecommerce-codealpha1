import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canChangeOrderAddress,
  computeAuthoritativeOrderTotals,
  formatOrderReference,
  formatTrackingNumber,
  getTrackingStageIndex,
  isValidTrackingStage,
  validateAddressInput,
  validateDeliveryDetails,
  validateOrderItems,
} from './orders.ts';

test('validateDeliveryDetails accepts valid Indian address and payment method', () => {
  const res = validateDeliveryDetails({
    customerName: 'Ananya Rao',
    customerEmail: 'ananya@example.com',
    phone: '+91 98765 43210',
    addressLine1: '14 Indiranagar 12th Main',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    paymentMethod: 'upi',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.value.postalCode, '560038');
    assert.equal(res.value.paymentMethod, 'upi');
  }
});

test('validateDeliveryDetails rejects invalid PIN code and email', () => {
  const badPin = validateDeliveryDetails({
    customerName: 'Ananya Rao',
    customerEmail: 'ananya@example.com',
    phone: '9876543210',
    addressLine1: '14 Indiranagar 12th Main',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '00123',
    paymentMethod: 'card',
  });
  assert.equal(badPin.ok, false);

  const badEmail = validateDeliveryDetails({
    customerName: 'Ananya Rao',
    customerEmail: 'not-an-email',
    phone: '9876543210',
    addressLine1: '14 Indiranagar 12th Main',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    paymentMethod: 'card',
  });
  assert.equal(badEmail.ok, false);
});

test('validateOrderItems merges duplicates and rejects invalid quantities', () => {
  const merged = validateOrderItems([
    { productId: 'solis-task-lamp', quantity: 1 },
    { productId: 'solis-task-lamp', quantity: 2 },
  ]);
  assert.equal(merged.ok, true);
  if (merged.ok) {
    assert.deepEqual(merged.value, [
      { productId: 'solis-task-lamp', quantity: 3 },
    ]);
  }

  assert.equal(validateOrderItems([]).ok, false);
  assert.equal(
    validateOrderItems([{ productId: 'solis-task-lamp', quantity: 0 }]).ok,
    false
  );
  assert.equal(
    validateOrderItems([{ productId: 'solis-task-lamp', quantity: 1.5 }]).ok,
    false
  );
});

test('computeAuthoritativeOrderTotals calculates INR shipping and rejects insufficient stock', () => {
  const catalog = [
    {
      id: 'atelier-desk-valet',
      name: 'Atelier Walnut Valet & Pen Set',
      pricePaise: 950000,
      stock: 5,
    },
    {
      id: 'mono-belt-turntable',
      name: 'Forma Mono Turntable',
      pricePaise: 6800000,
      stock: 1,
    },
    {
      id: 'out-item',
      name: 'Limited Edition Dock',
      pricePaise: 500000,
      stock: 0,
    },
  ];

  const underThreshold = computeAuthoritativeOrderTotals(
    [{ productId: 'atelier-desk-valet', quantity: 1 }],
    catalog
  );
  assert.equal(underThreshold.ok, true);
  if (underThreshold.ok) {
    assert.equal(underThreshold.value.subtotalPaise, 950000);
    assert.equal(underThreshold.value.shippingPaise, 49900);
    assert.equal(underThreshold.value.totalPaise, 999900);
  }

  const freeShip = computeAuthoritativeOrderTotals(
    [{ productId: 'mono-belt-turntable', quantity: 1 }],
    catalog
  );
  assert.equal(freeShip.ok, true);
  if (freeShip.ok) {
    assert.equal(freeShip.value.shippingPaise, 0);
    assert.equal(freeShip.value.totalPaise, 6800000);
  }

  const overStock = computeAuthoritativeOrderTotals(
    [{ productId: 'mono-belt-turntable', quantity: 2 }],
    catalog
  );
  assert.equal(overStock.ok, false);

  const outOfStock = computeAuthoritativeOrderTotals(
    [{ productId: 'out-item', quantity: 1 }],
    catalog
  );
  assert.equal(outOfStock.ok, false);
});

test('formatOrderReference produces clean uppercase Forma reference', () => {
  assert.equal(formatOrderReference(2026, 'a1b2c3'), 'FRM-2026-A1B2C3');
});

test('formatTrackingNumber and tracking stage helpers work accurately', () => {
  assert.equal(formatTrackingNumber('ab-12c34d56'), 'FRM-IN-AB12C34D');
  assert.equal(isValidTrackingStage('confirmed'), true);
  assert.equal(isValidTrackingStage('out_for_delivery'), true);
  assert.equal(isValidTrackingStage('unknown'), false);
  assert.equal(getTrackingStageIndex('confirmed'), 0);
  assert.equal(getTrackingStageIndex('shipped'), 2);
  assert.equal(getTrackingStageIndex('delivered'), 4);
  assert.equal(getTrackingStageIndex('fallback'), 0);
  assert.equal(canChangeOrderAddress('confirmed'), true);
  assert.equal(canChangeOrderAddress('packed'), true);
  assert.equal(canChangeOrderAddress('shipped'), true);
  assert.equal(canChangeOrderAddress('out_for_delivery'), false);
  assert.equal(canChangeOrderAddress('delivered'), false);
});

test('validateAddressInput validates Indian saved addresses and defaults label', () => {
  const valid = validateAddressInput({
    label: '',
    fullName: 'Vikram Nair',
    phone: '+91 98450 12345',
    addressLine1: '22 Jubilee Hills Road 36',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '500033',
    isDefault: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.label, 'Home');
    assert.equal(valid.value.isDefault, true);
  }

  const badPin = validateAddressInput({
    label: 'Office',
    fullName: 'Vikram Nair',
    phone: '9845012345',
    addressLine1: '22 Jubilee Hills Road 36',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '5000',
  });
  assert.equal(badPin.ok, false);

  const badPhone = validateAddressInput({
    label: 'Home',
    fullName: 'Vikram Nair',
    phone: '12345',
    addressLine1: '22 Jubilee Hills Road 36',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '500033',
  });
  assert.equal(badPhone.ok, false);
});

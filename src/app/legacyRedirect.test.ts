import { describe, expect, it } from 'vitest';
import { legacyHashToPath } from './legacyRedirect';

describe('legacy hash routes', () => {
  it.each([
    ['#/home', '/'],
    ['#/shop', '/shop'],
    ['#/shop/Leafy%20greens', '/shop/leafy-greens'],
    ['#/product/3', '/product/red-onions'],
    ['#/daily', '/daily-basket'],
    ['#/recipe/soup', '/recipes/garden-vegetable-soup'],
    ['#/farm/panagar', '/farms/panagar'],
    ['#/batch/4', '/harvest/FM-DEMO-0004'],
    ['#/account/orders', '/account/orders'],
    ['#/account/overview', '/account'],
    ['#/policy/privacy', '/policy/privacy'],
    ['#/checkout', '/checkout'],
    ['#/nonsense', '/'],
  ])('%s → %s', (hash, path) => {
    expect(legacyHashToPath(hash)).toBe(path);
  });

  it('ignores ordinary anchors', () => {
    expect(legacyHashToPath('#main')).toBeNull();
    expect(legacyHashToPath('')).toBeNull();
  });
});

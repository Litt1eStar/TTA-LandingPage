import { describe, it, expect } from 'vitest';
import { buildingsWithTopics, mapScrollLeft } from './venueBuildings';
import { venueBuildings } from '../data/venuesData';

describe('buildingsWithTopics', () => {
  it('returns every building on the map, in order', () => {
    expect(buildingsWithTopics().map(b => b.code)).toEqual(venueBuildings.map(b => b.code));
  });

  it('gives each building a topics array', () => {
    buildingsWithTopics().forEach(b => expect(Array.isArray(b.topics)).toBe(true));
  });
});

describe('mapScrollLeft', () => {
  const pins = [{ x: 30 }, { x: 57 }];

  it('centres the pins in the visible box', () => {
    // map 720 wide, box 312: pins span 216..410, centre 313 → scroll 313 - 156 = 157
    expect(mapScrollLeft(pins, 720, 312)).toBe(157);
  });

  it('never scrolls past either edge', () => {
    expect(mapScrollLeft([{ x: 2 }], 720, 312)).toBe(0);
    expect(mapScrollLeft([{ x: 99 }], 720, 312)).toBe(720 - 312);
  });

  it('does not scroll when the map fits', () => {
    expect(mapScrollLeft(pins, 1000, 1000)).toBe(0);
  });
});

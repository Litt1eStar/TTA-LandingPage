import { topicsData } from '../data/topicsData';
import { venueBuildings } from '../data/venuesData';

// One entry per competition. A card's groups are listed separately only when they have their
// own venue (e.g. the arts competitions); otherwise the card appears once, at its building.
const competitions = topicsData.flatMap((t) =>
  t.groups?.some((g) => g.buildingCode)
    ? t.groups.map((g) => ({
        id: `${t.id}-${g.name}`,
        name: g.name,
        icon: t.icon,
        buildingCode: g.buildingCode || t.buildingCode,
        building: g.building || t.building,
        date: g.date || t.date
      }))
    : [t]
);

export const buildingsWithTopics = () =>
  venueBuildings.map((b) => ({
    ...b,
    topics: competitions.filter((c) => c.buildingCode === b.code)
  }));

// Horizontal scroll that centres the pins (x in % of the map) in a box `boxWidth` wide.
export function mapScrollLeft(pins, mapWidth, boxWidth) {
  const max = mapWidth - boxWidth;
  if (max <= 0 || !pins.length) return 0;
  const xs = pins.map((p) => (p.x / 100) * mapWidth);
  const centre = (Math.min(...xs) + Math.max(...xs)) / 2;
  return Math.round(Math.min(max, Math.max(0, centre - boxWidth / 2)));
}

import type { MarketPrice, PriceChange, PriceGroupDTO, PricePoint } from "../dto/price.dto";

const round2 = (n: number) => Math.round(n * 100) / 100;
const mean = (points: PricePoint[]) => round2(points.reduce((sum, p) => sum + p.baseUnitPrice, 0) / points.length);

export function priceChange(previous: number | null, latest: number): PriceChange | null {
  if (previous === null) return null;
  return { amount: round2(latest - previous), percent: previous > 0 ? Math.round(((latest - previous) / previous) * 1000) / 10 : null };
}

/** `points` are oldest first. One group per base unit, because a price per cup and a price per kg can't be compared. */
export function groupPrices(points: PricePoint[]): PriceGroupDTO[] {
  const byUnit = Map.groupBy(points, (p) => p.baseUnit);
  return [...byUnit.values()]
    .map((group) => {
      const latest = group[group.length - 1];
      const previous = group[group.length - 2] ?? null;
      const by = (better: (a: number, b: number) => boolean) => group.reduce((best, p) => (better(p.baseUnitPrice, best.baseUnitPrice) ? p : best));
      return {
        baseUnit: latest.baseUnit,
        records: group.length,
        latest,
        previous,
        lowest: by((a, b) => a < b),
        highest: by((a, b) => a > b),
        average: mean(group),
        change: priceChange(previous?.baseUnitPrice ?? null, latest.baseUnitPrice),
        points: group,
        markets: compareMarkets(group),
      };
    })
    .sort((a, b) => b.latest.purchasedOn.localeCompare(a.latest.purchasedOn) || b.records - a.records);
}

/** Cheapest most recent price first. */
function compareMarkets(points: PricePoint[]): MarketPrice[] {
  return [...Map.groupBy(points, (p) => p.marketId).values()]
    .map((own) => {
      const last = own[own.length - 1];
      return { marketId: last.marketId, marketName: last.marketName, records: own.length, latest: last.baseUnitPrice, latestOn: last.purchasedOn, lowest: Math.min(...own.map((p) => p.baseUnitPrice)), average: mean(own) };
    })
    .sort((a, b) => a.latest - b.latest);
}

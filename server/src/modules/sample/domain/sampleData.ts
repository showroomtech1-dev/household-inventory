import type { Unit } from "../../../shared/domain/units";
import type { MarketKind } from "../../markets/dto/market.dto";

type Line = [name: string, quantity: number, unit: Unit, price: number];

/** Demonstration records. They are written only to a separate sample household, never beside real ones. */
export const SAMPLE_MARKETS: { name: string; kind: MarketKind; location: string; description: string }[] = [
  { name: "Mile 3 Market", kind: "open_market", location: "Diobu, Port Harcourt", description: "Best for foodstuff in bulk. Go early on Saturdays." },
  { name: "Creek Road Market", kind: "open_market", location: "Borokiri, Port Harcourt", description: "Fresh fish and seafood." },
  { name: "Oil Mill Market", kind: "open_market", location: "Rumuokwurusi, Port Harcourt", description: "Opens on Wednesdays. Good prices for oil and beans." },
  { name: "Everyday Supermarket", kind: "supermarket", location: "GRA Phase 2", description: "Toiletries and household items." },
];

export const SAMPLE_TRIPS: { daysAgo: number; market: string; notes: string | null; lines: Line[] }[] = [
  {
    daysAgo: 138,
    market: "Mile 3 Market",
    notes: "Monthly foodstuff run",
    lines: [
      ["Rice", 10, "kg", 19000],
      ["Beans", 4, "kg", 7200],
      ["Palm oil", 2, "litre", 3600],
      ["Egusi", 3, "cup", 3900],
      ["Crayfish", 2, "cup", 3400],
      ["Onion", 10, "bulb", 2000],
    ],
  },
  {
    daysAgo: 121,
    market: "Everyday Supermarket",
    notes: null,
    lines: [
      ["Toilet paper", 12, "roll", 4200],
      ["Detergent", 1, "pack", 2800],
      ["Toothpaste", 2, "piece", 2400],
      ["Milk", 3, "tin", 4500],
    ],
  },
  {
    daysAgo: 104,
    market: "Oil Mill Market",
    notes: "Oil was cheaper than Mile 3",
    lines: [
      ["Palm oil", 5, "litre", 8500],
      ["Groundnut oil", 3, "litre", 7800],
      ["Beans", 5, "kg", 8500],
      ["Garri", 2, "paint", 5000],
    ],
  },
  {
    daysAgo: 82,
    market: "Mile 3 Market",
    notes: null,
    lines: [
      ["Rice", 10, "kg", 20500],
      ["Crayfish", 2, "cup", 3800],
      ["Egusi", 2, "cup", 2800],
      ["Tomatoes", 20, "piece", 3000],
      ["Onion", 10, "bulb", 2300],
      ["Seasoning cubes", 2, "pack", 1600],
    ],
  },
  {
    daysAgo: 63,
    market: "Creek Road Market",
    notes: "Went for fresh fish",
    lines: [
      ["Catfish", 3, "kg", 13500],
      ["Crayfish", 2, "cup", 3500],
      ["Periwinkle", 3, "cup", 2400],
      ["Pepper", 15, "piece", 1200],
    ],
  },
  {
    daysAgo: 47,
    market: "Mile 3 Market",
    notes: null,
    lines: [
      ["Rice", 5, "kg", 11000],
      ["Beans", 4, "kg", 8000],
      ["Palm oil", 2, "litre", 4200],
      ["Tomatoes", 25, "piece", 4500],
      ["Onion", 12, "bulb", 3000],
      ["Chicken", 2, "kg", 9800],
    ],
  },
  {
    daysAgo: 33,
    market: "Everyday Supermarket",
    notes: null,
    lines: [
      ["Toilet paper", 12, "roll", 4800],
      ["Detergent", 1, "pack", 3100],
      ["Milk", 3, "tin", 4950],
      ["Bread", 1, "loaf", 1500],
    ],
  },
  {
    daysAgo: 21,
    market: "Oil Mill Market",
    notes: "Bargained well on the oil",
    lines: [
      ["Palm oil", 4, "litre", 7600],
      ["Groundnut oil", 2, "litre", 5800],
      ["Garri", 2, "paint", 5600],
      ["Yam", 3, "tuber", 9000],
    ],
  },
  {
    daysAgo: 6,
    market: "Mile 3 Market",
    notes: "Prices are up again",
    lines: [
      ["Rice", 5, "kg", 12000],
      ["Palm oil", 2, "litre", 4400],
      ["Egusi", 2, "cup", 4000],
      ["Crayfish", 1, "cup", 2100],
      ["Onion", 8, "bulb", 2200],
      ["Tomatoes", 15, "piece", 3300],
    ],
  },
];

/** `minimum` is the level at which it counts as running low. */
export const SAMPLE_STOCK: { name: string; quantity: number; unit: Unit; minimum: number | null; daysAgo: number }[] = [
  { name: "Rice", quantity: 5, unit: "kg", minimum: 2, daysAgo: 6 },
  { name: "Groundnut oil", quantity: 1, unit: "litre", minimum: 1, daysAgo: 2 },
  { name: "Salt", quantity: 0, unit: "pack", minimum: 1, daysAgo: 5 },
  { name: "Seasoning cubes", quantity: 2, unit: "pack", minimum: 1, daysAgo: 30 },
  { name: "Tomatoes", quantity: 3, unit: "piece", minimum: 5, daysAgo: 1 },
  { name: "Palm oil", quantity: 3, unit: "litre", minimum: 1, daysAgo: 6 },
  { name: "Beans", quantity: 0, unit: "kg", minimum: 1, daysAgo: 9 },
  { name: "Garri", quantity: 1.5, unit: "paint", minimum: 0.5, daysAgo: 21 },
  { name: "Crayfish", quantity: 1, unit: "cup", minimum: 0.5, daysAgo: 6 },
  { name: "Onion", quantity: 6, unit: "bulb", minimum: 3, daysAgo: 6 },
  { name: "Milk", quantity: 1, unit: "tin", minimum: 1, daysAgo: 3 },
  { name: "Toilet paper", quantity: 7, unit: "roll", minimum: 3, daysAgo: 33 },
  { name: "Detergent", quantity: 0, unit: "pack", minimum: 1, daysAgo: 1 },
  { name: "Egusi", quantity: 2, unit: "cup", minimum: 1, daysAgo: 6 },
];

export const SAMPLE_LIST: { name: string; items: { name: string; quantity: number; unit: Unit; priority: "low" | "normal" | "high" }[] } = {
  name: "Weekend market run",
  items: [
    { name: "Salt", quantity: 1, unit: "pack", priority: "high" },
    { name: "Groundnut oil", quantity: 2, unit: "litre", priority: "normal" },
    { name: "Chicken", quantity: 1, unit: "kg", priority: "normal" },
    { name: "Pepper", quantity: 10, unit: "piece", priority: "normal" },
    { name: "Bread", quantity: 1, unit: "loaf", priority: "low" },
  ],
};

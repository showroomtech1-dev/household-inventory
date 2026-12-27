export const FOOD_VIEWS = ["left", "finished"] as const;
export type FoodView = (typeof FOOD_VIEWS)[number];

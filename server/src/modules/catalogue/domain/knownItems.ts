import { normaliseName } from "../../../shared/domain/text";

export const CATEGORY_NAMES = ["Foodstuff", "Meat & Fish", "Vegetables", "Fruits", "Spices & Seasoning", "Oils", "Dairy & Eggs", "Drinks", "Bakery & Snacks", "Household Items", "Toiletries", "Baby & Kids", "Other"] as const;
export type CategoryName = (typeof CATEGORY_NAMES)[number];

/** Everyday items, used only to file a newly typed item in a sensible category. The person can always change it. */
const KNOWN: Partial<Record<CategoryName, string>> = {
  Foodstuff: "rice,beans,garri,yam,plantain,spaghetti,noodles,semovita,wheat flour,flour,egusi,ogbono,oat,cornflakes,sugar,honey,tomato paste,cocoyam,potato,sweet potato,irish potato,achi,ofor,poundo,fufu,akpu,corn,groundnut,coconut",
  "Meat & Fish": "meat,beef,goat meat,chicken,turkey,fish,stockfish,dry fish,mackerel,titus,catfish,crayfish,ponmo,shaki,snail,prawn,shrimp,periwinkle,gizzard,liver",
  Vegetables:
    "vegetable,ugu,pumpkin leaves,spinach,waterleaf,afang leaves,oha leaves,bitter leaf,uziza leaves,tomato,onion,pepper,scotch bonnet,tatashe,shombo,carrot,green pepper,cabbage,cucumber,lettuce,okra,garden egg,green beans,spring onion,utazi leaves",
  Fruits: "banana,orange,apple,pineapple,watermelon,pawpaw,mango,avocado,grape,lemon,lime",
  "Spices & Seasoning": "salt,seasoning,seasoning cubes,maggi,knorr,curry,curry powder,thyme,ginger,garlic,nutmeg,black pepper,cameroon pepper,ogiri,iru,locust beans,pepper soup spice,uziza seed,uda,ehuru,bay leaves,ground pepper",
  Oils: "palm oil,groundnut oil,vegetable oil,olive oil,coconut oil,butter,margarine",
  "Dairy & Eggs": "milk,eggs,egg,yoghurt,yogurt,cheese",
  Drinks: "water,juice,tea,coffee,milo,bournvita,malt,soft drinks",
  "Bakery & Snacks": "bread,biscuits,chin chin,cake,plantain chips",
  "Household Items": "detergent,washing powder,bleach,dish soap,dishwashing liquid,sponge,broom,matches,candles,batteries,bin bags,foil,cooking gas,charcoal,insecticide,air freshener",
  Toiletries: "soap,bathing soap,toothpaste,toothbrush,toilet paper,tissue,shampoo,body cream,deodorant,sanitary pads,cotton wool,razor",
  "Baby & Kids": "diapers,wipes,baby food,formula",
};

const INDEX = new Map(Object.entries(KNOWN).flatMap(([category, names]) => names.split(",").map((n) => [normaliseName(n), category as CategoryName] as const)));

export function guessCategory(name: string): CategoryName | null {
  const key = normaliseName(name);
  return INDEX.get(key) ?? INDEX.get(key.split(" ").pop() ?? "") ?? null;
}

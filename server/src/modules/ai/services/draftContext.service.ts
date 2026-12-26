import type { Actor } from "../../../shared/http/actor";
import { CatalogueService } from "../../catalogue/services/catalogue.service";
import { cleanName, usableQuantity } from "../domain/draftItems";
import type { DraftItem } from "../dto/ai.dto";
import type { GenerateJsonResult } from "./ai.service";

const MAX_KNOWN_ITEMS = 200;
type ReadItem = Pick<DraftItem, "name" | "unit"> & { quantity: number | null; suggested: boolean };

/** What every draft needs from the household, read through the ordinary catalogue service. */
export class DraftContextService {
  static Instance = new DraftContextService();
  constructor(private readonly catalogue = CatalogueService.Instance) {}

  /** Item names only, so the model spells things the way this household already does. */
  knownItems(actor: Actor): Promise<string[]> {
    return this.catalogue.itemNames(actor, MAX_KNOWN_ITEMS);
  }

  /** Cleans up the lines and links each to the household's own item where there is one. */
  async items<T extends ReadItem>(actor: Actor, read: T[], max: number): Promise<(Omit<T, "quantity"> & DraftItem & { suggested: boolean })[]> {
    const lines = read.map((i) => ({ ...i, name: cleanName(i.name) })).filter((i) => i.name);
    const known = await this.catalogue.match(actor, [...new Set(lines.map((l) => l.name))]);
    return lines.slice(0, max).map((l) => {
      const item = known.get(l.name);
      return { ...l, itemId: item?.id ?? null, name: item?.name ?? l.name, quantity: usableQuantity(l.quantity), suggested: l.suggested || !l.quantity };
    });
  }

  meta = ({ provider, model, creditsCharged }: GenerateJsonResult<unknown>) => ({ provider, model, creditsCharged });
}

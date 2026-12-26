import { normaliseName } from "../../../shared/domain/text";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { guessCategory } from "../domain/knownItems";
import type { ItemRecord, ItemRef } from "../dto/catalogue.dto";
import { CategoryRepository } from "../repositories/category.repository";
import { ItemRepository } from "../repositories/item.repository";
import type { ListItemsQuery, UpdateItemInput } from "../validators/catalogue.schema";

export class CatalogueService {
  static Instance = new CatalogueService();
  private constructor(
    private readonly items = ItemRepository.Instance,
    private readonly categories = CategoryRepository.Instance,
  ) {}

  search(actor: Actor, query: ListItemsQuery) {
    return this.items.search(actor.householdId, query, query);
  }

  itemNames(actor: Actor, limit: number): Promise<string[]> {
    return this.items.names(actor.householdId, limit);
  }

  /** The household's own items behind these names, whatever the spelling. Creates nothing. */
  async match(actor: Actor, names: string[]): Promise<Map<string, ItemRecord>> {
    const keys = [...new Set(names.map(normaliseName))];
    const byKey = new Map((keys.length ? await this.items.findByKeys(keys, actor.householdId) : []).map((i) => [i.normalizedName, i]));
    return new Map(names.flatMap((n) => (byKey.has(normaliseName(n)) ? [[n, byKey.get(normaliseName(n))!] as const] : [])));
  }

  /**
   * Turns what forms send into catalogue items, creating the ones that don't exist yet.
   * The result lines up with `refs`, so two spellings of one item resolve to the same record.
   */
  async resolve(actor: Pick<Actor, "id" | "householdId">, refs: ItemRef[], tx: Tx): Promise<ItemRecord[]> {
    const ids = [...new Set(refs.flatMap((r) => (r.itemId ? [r.itemId] : [])))];
    const known = new Map((ids.length ? await this.items.findMany(ids, actor.householdId, tx) : []).map((i) => [i.id, i]));
    if (known.size !== ids.length) throw AppError.notFound("One of those items no longer exists");

    const named = new Map(refs.filter((r) => !r.itemId).map((r) => [normaliseName(r.name!), r]));
    const keys = [...named.keys()];
    const byKey = new Map((keys.length ? await this.items.findByKeys(keys, actor.householdId, tx) : []).map((i) => [i.normalizedName, i]));
    const missing = keys.filter((k) => !byKey.has(k));
    if (missing.length) {
      const rows = await Promise.all(
        missing.map(async (key) => {
          const ref = named.get(key)!;
          return { householdId: actor.householdId, name: ref.name!, normalizedName: key, categoryId: await this.categoryFor(actor.householdId, ref, tx), defaultUnit: ref.unit, createdBy: actor.id };
        }),
      );
      await this.items.insertMissing(rows, tx);
      for (const item of await this.items.findByKeys(missing, actor.householdId, tx)) byKey.set(item.normalizedName, item);
    }
    return refs.map((r) => (r.itemId ? known.get(r.itemId)! : byKey.get(normaliseName(r.name!))!));
  }

  private async categoryFor(householdId: string, ref: ItemRef, tx: Tx): Promise<string | null> {
    if (ref.categoryId) {
      await this.assertCategory(ref.categoryId, householdId, tx);
      return ref.categoryId;
    }
    const guess = guessCategory(ref.name!);
    return guess ? this.categories.builtInId(guess) : null;
  }

  private async assertCategory(id: string, householdId: string, tx?: Tx): Promise<void> {
    if (!(await this.categories.isVisible(id, householdId, tx))) throw AppError.unprocessable("Choose a category from the list", [{ field: "categoryId", message: "Choose a category from the list" }]);
  }

  async updateItem(actor: Actor, id: string, input: UpdateItemInput, tx?: Tx): Promise<void> {
    const [item] = await this.items.findMany([id], actor.householdId, tx);
    if (!item) throw AppError.notFound("Item not found");
    if (input.categoryId) await this.assertCategory(input.categoryId, actor.householdId, tx);
    const normalizedName = input.name ? normaliseName(input.name) : undefined;
    if (normalizedName) {
      const [clash] = await this.items.findByKeys([normalizedName], actor.householdId, tx);
      if (clash && clash.id !== id) throw AppError.conflict(`You already have "${clash.name}"`, [{ field: "name", message: `You already have "${clash.name}"` }]);
    }
    await this.items.updateItem(id, { ...input, normalizedName }, tx);
  }

  listCategories(actor: Actor) {
    return this.categories.listVisible(actor.householdId);
  }

  private async assertNameFree(actor: Actor, name: string, exceptId?: string): Promise<void> {
    if (await this.categories.nameTaken(name, actor.householdId, exceptId)) throw AppError.conflict("That category already exists", [{ field: "name", message: "That category already exists" }]);
  }

  async createCategory(actor: Actor, name: string) {
    await this.assertNameFree(actor, name);
    return this.categories.createCategory(actor.householdId, name);
  }

  async renameCategory(actor: Actor, id: string, name: string): Promise<void> {
    if (!(await this.categories.findOwn(id, actor.householdId))) throw AppError.notFound("Category not found");
    await this.assertNameFree(actor, name, id);
    await this.categories.rename(id, name);
  }

  async removeCategory(actor: Actor, id: string): Promise<void> {
    if (!(await this.categories.findOwn(id, actor.householdId))) throw AppError.notFound("Category not found");
    await runInTransaction((tx) => this.categories.retire(id, actor.householdId, tx));
  }
}

import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

/** What went into one pot, whether or not the recipe has it. */
@Entity("cooked_food_ingredients")
@Index("UQ_cooked_food_ingredients_item", ["foodId", "itemId"], { unique: true })
@Check(`"quantity" > 0 AND "taken" >= 0 AND ("taken" = 0 OR "taken_unit" IS NOT NULL)`)
export class CookedFoodIngredient extends AppendOnlyEntity {
  @Column({ name: "food_id", type: "uuid" })
  foodId: string;
  @ForeignKey("CookedFood", "food_id", "CASCADE")
  food?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  @Column({ type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantity: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  /** How much of it really came out of household stock, so a correction can put the right amount back. */
  @Column({ type: "numeric", precision: 12, scale: 3, default: 0, transformer: numericTransformer })
  taken: number;

  @Column({ name: "taken_unit", type: "varchar", length: 12, nullable: true })
  takenUnit: string | null;

  @Column({ name: "sort_order", type: "smallint", default: 0 })
  sortOrder: number;
}

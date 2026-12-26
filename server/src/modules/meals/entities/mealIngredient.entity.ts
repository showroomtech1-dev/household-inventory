import { Check, Column, Entity, Index } from "typeorm";
import { AppendOnlyEntity, ForeignKey, numericTransformer } from "../../../shared/entities/baseEntity";

@Entity("meal_ingredients")
@Index("UQ_meal_ingredients_item", ["mealId", "itemId"], { unique: true })
@Check(`"quantity" > 0`)
export class MealIngredient extends AppendOnlyEntity {
  @Column({ name: "meal_id", type: "uuid" })
  mealId: string;
  @ForeignKey("Meal", "meal_id", "CASCADE")
  meal?: unknown;

  @Column({ name: "item_id", type: "uuid" })
  itemId: string;
  @ForeignKey("Item", "item_id", "CASCADE")
  item?: unknown;

  @Column({ type: "numeric", precision: 12, scale: 3, transformer: numericTransformer })
  quantity: number;

  @Column({ type: "varchar", length: 12 })
  unit: string;

  @Column({ type: "varchar", length: 200, nullable: true })
  note: string | null;

  @Column({ name: "sort_order", type: "smallint", default: 0 })
  sortOrder: number;
}

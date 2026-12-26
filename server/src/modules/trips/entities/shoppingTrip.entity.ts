import { Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("shopping_trips")
@Index(["householdId", "shoppedOn"])
@Index("UQ_shopping_trips_list", ["shoppingListId"], { unique: true, where: `"shopping_list_id" IS NOT NULL` })
export class ShoppingTrip extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "market_id", type: "uuid" })
  marketId: string;
  @ForeignKey("Market", "market_id")
  market?: unknown;

  /** The market's name on the day, kept even if the market is renamed later. */
  @Column({ name: "market_name", type: "varchar", length: 120 })
  marketName: string;

  @Column({ name: "shopping_list_id", type: "uuid", nullable: true })
  shoppingListId: string | null;
  @ForeignKey("ShoppingList", "shopping_list_id", "SET NULL", true)
  shoppingList?: unknown;

  @Column({ name: "shopped_on", type: "date" })
  shoppedOn: string;

  @Column({ type: "char", length: 3 })
  currency: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  notes: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}

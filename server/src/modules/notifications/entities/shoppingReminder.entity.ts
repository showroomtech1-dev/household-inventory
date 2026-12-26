import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("shopping_reminders")
@Index("IDX_shopping_reminders_due", ["remindAt"], { where: `"status" = 'pending' AND "deleted_at" IS NULL` })
@Check(`"status" IN ('pending','done')`)
@Check(`"repeat" IN ('none','weekly','fortnightly','monthly')`)
export class ShoppingReminder extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ name: "user_id", type: "uuid" })
  userId: string;
  @ForeignKey("User", "user_id", "CASCADE")
  user?: unknown;

  @Column({ name: "shopping_list_id", type: "uuid", nullable: true })
  shoppingListId: string | null;
  @ForeignKey("ShoppingList", "shopping_list_id", "SET NULL", true)
  shoppingList?: unknown;

  @Column({ type: "varchar", length: 160 })
  title: string;

  @Column({ name: "remind_at", type: "timestamptz" })
  remindAt: Date;

  @Column({ type: "varchar", length: 12, default: "none" })
  repeat: string;

  @Column({ type: "varchar", length: 10, default: "pending" })
  status: string;
}

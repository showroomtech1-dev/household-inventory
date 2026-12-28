import { Check, Column, Entity, JoinColumn, OneToOne } from "typeorm";
import { AppendOnlyEntity, ForeignKey } from "../../../shared/entities/baseEntity";

/** One step of how a meal is made. It keeps its id when the meal is saved again, so its photo stays with it. */
@Entity("meal_steps")
@Check(`"minutes" > 0`)
export class MealStep extends AppendOnlyEntity {
  @Column({ name: "meal_id", type: "uuid" })
  mealId: string;
  @ForeignKey("Meal", "meal_id", "CASCADE")
  meal?: unknown;

  @Column({ type: "varchar", length: 600 })
  text: string;

  /** About how long it takes. */
  @Column({ type: "smallint", nullable: true })
  minutes: number | null;

  @Column({ name: "sort_order", type: "smallint", default: 0 })
  sortOrder: number;
}

/** An optional picture of a step, always a JPEG. A new photo is a new row, so its id tells the app that the picture changed. */
@Entity("meal_step_photos")
export class MealStepPhoto extends AppendOnlyEntity {
  @Column({ name: "step_id", type: "uuid" })
  stepId: string;
  @OneToOne("MealStep", { onDelete: "CASCADE", nullable: false })
  @JoinColumn({ name: "step_id" })
  step?: unknown;

  @Column({ type: "bytea" })
  data: Buffer;

  /** Small enough to send with the meal. */
  @Column({ type: "bytea" })
  thumbnail: Buffer;
}

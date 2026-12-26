import { Column, Entity } from "typeorm";
import { BaseEntity } from "../../../shared/entities/baseEntity";

@Entity("households")
export class Household extends BaseEntity {
  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ type: "char", length: 3, default: "NGN" })
  currency: string;

  /** Demonstration data lives in a household of its own, so it can never mix with real records. */
  @Column({ name: "is_sample", type: "boolean", default: false })
  isSample: boolean;
}

import { Check, Column, Entity, Index } from "typeorm";
import { BaseEntity, ForeignKey } from "../../../shared/entities/baseEntity";

@Entity("markets")
@Index("UQ_markets_name", ["householdId", "normalizedName"], { unique: true, where: `"deleted_at" IS NULL` })
@Check(`"kind" IN ('open_market','shop','supermarket','online','other')`)
export class Market extends BaseEntity {
  @Column({ name: "household_id", type: "uuid" })
  householdId: string;
  @ForeignKey("Household", "household_id", "CASCADE")
  household?: unknown;

  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ name: "normalized_name", type: "varchar", length: 120 })
  normalizedName: string;

  @Column({ type: "varchar", length: 20, default: "open_market" })
  kind: string;

  @Column({ type: "varchar", length: 200, nullable: true })
  location: string | null;

  @Column({ type: "varchar", length: 500, nullable: true })
  description: string | null;

  @Column({ name: "created_by", type: "uuid", nullable: true })
  createdBy: string | null;
}

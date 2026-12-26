import { CreateDateColumn, DeleteDateColumn, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, type ValueTransformer } from "typeorm";

export abstract class AppendOnlyEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;
}

export abstract class BaseEntity extends AppendOnlyEntity {
  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamptz", nullable: true })
  deletedAt: Date | null;
}

/** A foreign key that references its target by class name, so entity files never import each other (Backend Guide §9.2). Always indexed. */
export function ForeignKey(target: string, column: string, onDelete: "CASCADE" | "SET NULL" | "NO ACTION" = "NO ACTION", nullable = false): PropertyDecorator {
  return (proto, key) => {
    ManyToOne(target, { onDelete, nullable })(proto, key as string);
    JoinColumn({ name: column })(proto, key as string);
    Index()(proto, key as string);
  };
}

/** pg returns numeric columns as strings. */
export const numericTransformer: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v === null || v === undefined ? v : Number(v)),
};

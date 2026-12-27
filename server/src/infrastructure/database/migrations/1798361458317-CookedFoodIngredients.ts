import { MigrationInterface, QueryRunner } from "typeorm";

export class CookedFoodIngredients1798361458317 implements MigrationInterface {
    name = 'CookedFoodIngredients1798361458317'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "cooked_food_ingredients" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "food_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "taken" numeric(12, 3) NOT NULL DEFAULT '0',
                "taken_unit" character varying(12),
                "sort_order" smallint NOT NULL DEFAULT '0',
                CONSTRAINT "CHK_5ec99e6ae9836bb0a5bf99b373" CHECK (
                    "quantity" > 0
                    AND "taken" >= 0
                    AND (
                        "taken" = 0
                        OR "taken_unit" IS NOT NULL
                    )
                ),
                CONSTRAINT "PK_870741f4e478dec9c83ed54b37b" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_580a39e56b7555f434b85479f9" ON "cooked_food_ingredients" ("food_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_d3dcc9ae6616d53f42d50d5d6d" ON "cooked_food_ingredients" ("item_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_cooked_food_ingredients_item" ON "cooked_food_ingredients" ("food_id", "item_id")
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_food_ingredients"
            ADD CONSTRAINT "FK_580a39e56b7555f434b85479f9f" FOREIGN KEY ("food_id") REFERENCES "cooked_foods"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_food_ingredients"
            ADD CONSTRAINT "FK_d3dcc9ae6616d53f42d50d5d6d8" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        // Pots saved before this kept no list. What they took out of stock was logged in the same transaction, so it carries the same time.
        await queryRunner.query(`
            INSERT INTO "cooked_food_ingredients" ("food_id", "item_id", "quantity", "unit", "taken", "taken_unit")
            SELECT f."id", inv."item_id", -x."quantity_change", x."unit", -x."quantity_change", x."unit"
            FROM "cooked_foods" f
                JOIN "inventory_transactions" x ON x."household_id" = f."household_id" AND x."created_at" = f."created_at" AND x."kind" = 'use' AND x."quantity_change" < 0
                JOIN "household_inventories" inv ON inv."id" = x."inventory_id"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "cooked_food_ingredients" DROP CONSTRAINT "FK_d3dcc9ae6616d53f42d50d5d6d8"
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_food_ingredients" DROP CONSTRAINT "FK_580a39e56b7555f434b85479f9f"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_cooked_food_ingredients_item"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_d3dcc9ae6616d53f42d50d5d6d"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_580a39e56b7555f434b85479f9"
        `);
        await queryRunner.query(`
            DROP TABLE "cooked_food_ingredients"
        `);
    }

}

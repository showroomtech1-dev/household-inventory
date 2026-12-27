import { MigrationInterface, QueryRunner } from "typeorm";

export class CookedFood1798358363366 implements MigrationInterface {
    name = 'CookedFood1798358363366'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "cooked_foods" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "meal_id" uuid,
                "name" character varying(120) NOT NULL,
                "cooked_on" date NOT NULL,
                "portions" smallint NOT NULL,
                "portions_left" smallint NOT NULL,
                "status" character varying(12) NOT NULL,
                "flagged_low" boolean NOT NULL DEFAULT false,
                "status_since" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "note" character varying(300),
                "created_by" uuid,
                CONSTRAINT "CHK_a8c5868e367fe61c7f54155dd6" CHECK (
                    "status" IN ('in_stock', 'running_low', 'finished')
                ),
                CONSTRAINT "CHK_2ec98c907d4f9b9b8949f07da4" CHECK (
                    "portions" > 0
                    AND "portions_left" >= 0
                    AND "portions_left" <= "portions"
                ),
                CONSTRAINT "PK_82a1af995677ebe4574985b381a" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_efc757dd1965f233d5f1445449" ON "cooked_foods" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_19a47db1d921f2e10230809ac6" ON "cooked_foods" ("meal_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9d84728f6ca60fadd53ee3b23f" ON "cooked_foods" ("household_id", "status", "cooked_on")
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_foods"
            ADD CONSTRAINT "FK_efc757dd1965f233d5f14454492" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_foods"
            ADD CONSTRAINT "FK_19a47db1d921f2e10230809ac6d" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "cooked_foods" DROP CONSTRAINT "FK_19a47db1d921f2e10230809ac6d"
        `);
        await queryRunner.query(`
            ALTER TABLE "cooked_foods" DROP CONSTRAINT "FK_efc757dd1965f233d5f14454492"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9d84728f6ca60fadd53ee3b23f"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_19a47db1d921f2e10230809ac6"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_efc757dd1965f233d5f1445449"
        `);
        await queryRunner.query(`
            DROP TABLE "cooked_foods"
        `);
    }

}

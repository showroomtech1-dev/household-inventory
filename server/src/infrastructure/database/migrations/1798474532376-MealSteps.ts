import { MigrationInterface, QueryRunner } from "typeorm";

export class MealSteps1798474532376 implements MigrationInterface {
    name = 'MealSteps1798474532376'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "meal_steps" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "meal_id" uuid NOT NULL,
                "text" character varying(600) NOT NULL,
                "minutes" smallint,
                "sort_order" smallint NOT NULL DEFAULT '0',
                CONSTRAINT "CHK_53789217660a52f220d005ad6f" CHECK ("minutes" > 0),
                CONSTRAINT "PK_d4aa20b0cd3cda41dd36de9b132" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_7815e51557e7db0c540b39296c" ON "meal_steps" ("meal_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "meal_step_photos" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "step_id" uuid NOT NULL,
                "data" bytea NOT NULL,
                "thumbnail" bytea NOT NULL,
                CONSTRAINT "REL_434810ba7978a2cb66a0352dc3" UNIQUE ("step_id"),
                CONSTRAINT "PK_cac1d265734cbeaa887a2f32e30" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_steps"
            ADD CONSTRAINT "FK_7815e51557e7db0c540b39296c8" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_step_photos"
            ADD CONSTRAINT "FK_434810ba7978a2cb66a0352dc34" FOREIGN KEY ("step_id") REFERENCES "meal_steps"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "meal_step_photos" DROP CONSTRAINT "FK_434810ba7978a2cb66a0352dc34"
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_steps" DROP CONSTRAINT "FK_7815e51557e7db0c540b39296c8"
        `);
        await queryRunner.query(`
            DROP TABLE "meal_step_photos"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_7815e51557e7db0c540b39296c"
        `);
        await queryRunner.query(`
            DROP TABLE "meal_steps"
        `);
    }

}

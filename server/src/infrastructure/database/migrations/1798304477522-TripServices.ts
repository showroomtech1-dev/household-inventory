import { MigrationInterface, QueryRunner } from "typeorm";

export class TripServices1798304477522 implements MigrationInterface {
    name = 'TripServices1798304477522'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_services" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "trip_id" uuid NOT NULL,
                "name" character varying(60) NOT NULL,
                "total_price" numeric(14, 2),
                "created_by" uuid,
                CONSTRAINT "CHK_80c4ac8148750df6ead7831173" CHECK (
                    "total_price" IS NULL
                    OR "total_price" >= 0
                ),
                CONSTRAINT "PK_7bcc5406f331b7cc5866c61c84d" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9d681a76eb55bda59f4128cd2f" ON "shopping_trip_services" ("trip_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_service_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "service_id" uuid NOT NULL,
                "trip_item_id" uuid NOT NULL,
                CONSTRAINT "PK_96b1103f9e811392c0023bc3613" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_6d56cb4cd9be8084b697951360" ON "shopping_trip_service_items" ("service_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_33dd1c7d4c59b8342bf6e07358" ON "shopping_trip_service_items" ("trip_item_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_shopping_trip_service_items" ON "shopping_trip_service_items" ("service_id", "trip_item_id")
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_services"
            ADD CONSTRAINT "FK_9d681a76eb55bda59f4128cd2fb" FOREIGN KEY ("trip_id") REFERENCES "shopping_trips"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_service_items"
            ADD CONSTRAINT "FK_6d56cb4cd9be8084b6979513604" FOREIGN KEY ("service_id") REFERENCES "shopping_trip_services"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_service_items"
            ADD CONSTRAINT "FK_33dd1c7d4c59b8342bf6e073580" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_service_items" DROP CONSTRAINT "FK_33dd1c7d4c59b8342bf6e073580"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_service_items" DROP CONSTRAINT "FK_6d56cb4cd9be8084b6979513604"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_services" DROP CONSTRAINT "FK_9d681a76eb55bda59f4128cd2fb"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_shopping_trip_service_items"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_33dd1c7d4c59b8342bf6e07358"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_6d56cb4cd9be8084b697951360"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_service_items"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9d681a76eb55bda59f4128cd2f"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_services"
        `);
    }

}

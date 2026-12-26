import { MigrationInterface, QueryRunner } from "typeorm";

export class TripItemPhotos1798304432399 implements MigrationInterface {
    name = 'TripItemPhotos1798304432399'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_item_photos" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "trip_item_id" uuid NOT NULL,
                "data" bytea NOT NULL,
                "thumbnail" bytea NOT NULL,
                CONSTRAINT "REL_547531bea735804d6df49065ad" UNIQUE ("trip_item_id"),
                CONSTRAINT "PK_222bfffdd3368c2536ea378d512" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_item_photos"
            ADD CONSTRAINT "FK_547531bea735804d6df49065ad5" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_item_photos" DROP CONSTRAINT "FK_547531bea735804d6df49065ad5"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_item_photos"
        `);
    }

}

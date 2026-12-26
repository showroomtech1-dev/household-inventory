import { MigrationInterface, QueryRunner } from "typeorm";

export class TripItemReviews1798313524394 implements MigrationInterface {
    name = 'TripItemReviews1798313524394'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_item_reviews" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "trip_item_id" uuid NOT NULL,
                "rating" character varying(8) NOT NULL,
                "note" character varying(300),
                "created_by" uuid,
                CONSTRAINT "REL_a2b7d5e7ba31799ddc3609a49c" UNIQUE ("trip_item_id"),
                CONSTRAINT "CHK_f7fc4aab1e606ec2cd31775861" CHECK ("rating" IN ('good', 'okay', 'bad')),
                CONSTRAINT "PK_38426426e71a68f12d0b35dd89a" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_item_reviews"
            ADD CONSTRAINT "FK_a2b7d5e7ba31799ddc3609a49ca" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_item_reviews" DROP CONSTRAINT "FK_a2b7d5e7ba31799ddc3609a49ca"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_item_reviews"
        `);
    }

}

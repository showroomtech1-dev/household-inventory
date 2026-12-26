import { MigrationInterface, QueryRunner } from "typeorm";

export class TripItemDescription1798303428335 implements MigrationInterface {
    name = 'TripItemDescription1798303428335'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items"
            ADD "description" character varying(300)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items" DROP COLUMN "description"
        `);
    }

}

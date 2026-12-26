import { MigrationInterface, QueryRunner } from "typeorm";

export class TripServiceDescription1798306000000 implements MigrationInterface {
    name = 'TripServiceDescription1798306000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_services"
            ADD "description" character varying(300)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_services" DROP COLUMN "description"
        `);
    }

}

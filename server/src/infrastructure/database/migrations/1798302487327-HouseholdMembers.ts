import { MigrationInterface, QueryRunner } from "typeorm";

export class HouseholdMembers1798302487327 implements MigrationInterface {
    name = 'HouseholdMembers1798302487327'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "household_invitations" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "household_id" uuid NOT NULL,
                "email" character varying(254) NOT NULL,
                "role" character varying(20) NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "invited_by" uuid,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "CHK_0e9e7412bf6738a4608ff462cd" CHECK ("role" IN ('manager', 'helper')),
                CONSTRAINT "PK_0cdfc7104136992d26e6fe584d9" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_dae78d07e961492b3c0cd30add" ON "household_invitations" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_3eef1a283a66c98bd40d9b8aa8" ON "household_invitations" ("invited_by")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_household_invitations_email" ON "household_invitations" ("email")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_household_invitations_token" ON "household_invitations" ("token_hash")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_household_invitations_email" ON "household_invitations" ("household_id", "email")
        `);
        await queryRunner.query(`
            CREATE TABLE "household_members" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "household_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "role" character varying(20) NOT NULL,
                CONSTRAINT "CHK_882f33eb2358c6b26a95700691" CHECK ("role" IN ('owner', 'manager', 'helper')),
                CONSTRAINT "PK_198055660706bdbea68909fdb01" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_6b8b13e8e04d123ec8cb8b5c31" ON "household_members" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_7e5f19ba92bb79aa4a6400e382" ON "household_members" ("user_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_household_members_person" ON "household_members" ("user_id", "household_id")
        `);
        await queryRunner.query(`
            ALTER TABLE "household_invitations"
            ADD CONSTRAINT "FK_dae78d07e961492b3c0cd30adde" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "household_invitations"
            ADD CONSTRAINT "FK_3eef1a283a66c98bd40d9b8aa86" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "household_members"
            ADD CONSTRAINT "FK_6b8b13e8e04d123ec8cb8b5c318" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "household_members"
            ADD CONSTRAINT "FK_7e5f19ba92bb79aa4a6400e3827" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        // Everyone so far has a household to themselves, so each of them owns it.
        await queryRunner.query(`
            INSERT INTO "household_members" ("household_id", "user_id", "role", "created_at")
            SELECT "household_id", "id", 'owner', "created_at" FROM "users"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "household_members" DROP CONSTRAINT "FK_7e5f19ba92bb79aa4a6400e3827"
        `);
        await queryRunner.query(`
            ALTER TABLE "household_members" DROP CONSTRAINT "FK_6b8b13e8e04d123ec8cb8b5c318"
        `);
        await queryRunner.query(`
            ALTER TABLE "household_invitations" DROP CONSTRAINT "FK_3eef1a283a66c98bd40d9b8aa86"
        `);
        await queryRunner.query(`
            ALTER TABLE "household_invitations" DROP CONSTRAINT "FK_dae78d07e961492b3c0cd30adde"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_household_members_person"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_7e5f19ba92bb79aa4a6400e382"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_6b8b13e8e04d123ec8cb8b5c31"
        `);
        await queryRunner.query(`
            DROP TABLE "household_members"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_household_invitations_email"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_household_invitations_token"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_household_invitations_email"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_3eef1a283a66c98bd40d9b8aa8"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_dae78d07e961492b3c0cd30add"
        `);
        await queryRunner.query(`
            DROP TABLE "household_invitations"
        `);
    }

}

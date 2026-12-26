import { MigrationInterface, QueryRunner } from "typeorm";

export class AiLayer1798298308418 implements MigrationInterface {
    name = 'AiLayer1798298308418'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "ai_credentials" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "user_id" uuid,
                "provider" character varying(20) NOT NULL,
                "name" character varying(60),
                "model" character varying(200) NOT NULL,
                "feature_models" jsonb NOT NULL DEFAULT '{}',
                "favorite_models" jsonb NOT NULL DEFAULT '[]',
                "base_url" character varying(500),
                "key_ciphertext" text NOT NULL,
                "key_last4" character varying(4) NOT NULL DEFAULT '',
                "is_active" boolean NOT NULL DEFAULT false,
                "updated_by_id" uuid,
                CONSTRAINT "CHK_48bdc7c77f42325fb46b5809a5" CHECK (
                    "provider" IN ('anthropic', 'openai', 'gemini', 'ollama')
                ),
                CONSTRAINT "PK_6f51574e76d585a7f695d6493b7" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_2202dcf9f3ef8052d59cce4f7a" ON "ai_credentials" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_1d45fe4afc5c42a6bef8f55db9" ON "ai_credentials" ("updated_by_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_ai_credentials_active_platform" ON "ai_credentials" ("is_active")
            WHERE "is_active"
                AND "user_id" IS NULL
                AND "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_ai_credentials_active_own" ON "ai_credentials" ("user_id")
            WHERE "is_active"
                AND "user_id" IS NOT NULL
                AND "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "ai_credit_accounts" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "balance" bigint NOT NULL DEFAULT '0',
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_09b9dfe4f986e637f73bc61caa" CHECK ("balance" >= 0),
                CONSTRAINT "PK_bd2acb51b56cc70517aa90c7a0a" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_381cafb85bb3eab0efb242b529" ON "ai_credit_accounts" ("user_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_ai_credit_accounts_user" ON "ai_credit_accounts" ("user_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "ai_credit_transactions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "type" character varying(12) NOT NULL,
                "amount" bigint NOT NULL,
                "balance_after" bigint NOT NULL,
                "feature" character varying(40),
                "note" character varying(200),
                "actor_id" uuid,
                "hidden_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "CHK_4e1132e6af131f793acc6de98b" CHECK ("type" IN ('grant', 'adjustment', 'usage')),
                CONSTRAINT "PK_32f28848489fa4938ef2e4e4642" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_cc12cfb83ad415d959afc45216" ON "ai_credit_transactions" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_778b9390205484e3b4a49f676b" ON "ai_credit_transactions" ("actor_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ai_credit_transactions_user" ON "ai_credit_transactions" ("user_id", "created_at")
        `);
        await queryRunner.query(`
            CREATE TABLE "ai_settings" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "scope" character varying(10) NOT NULL DEFAULT 'platform',
                "metered" boolean NOT NULL DEFAULT true,
                "updated_by_id" uuid,
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_8ced6e8043b7a4c54555b2c16e" CHECK ("scope" = 'platform'),
                CONSTRAINT "PK_b6c95e8fdde441f7e72e1d4f10c" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8c5a3c49dc100fac23618f4c1d" ON "ai_settings" ("updated_by_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_ai_settings_scope" ON "ai_settings" ("scope")
        `);
        await queryRunner.query(`
            CREATE TABLE "ai_usage_logs" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid,
                "key_source" character varying(10) NOT NULL,
                "credential_id" uuid NOT NULL,
                "provider" character varying(20) NOT NULL,
                "model" character varying(200) NOT NULL,
                "feature" character varying(40) NOT NULL,
                "input_tokens" integer NOT NULL DEFAULT '0',
                "output_tokens" integer NOT NULL DEFAULT '0',
                "status" character varying(10) NOT NULL,
                "error_kind" character varying(30),
                "superseded" boolean NOT NULL DEFAULT false,
                "duration_ms" integer NOT NULL,
                CONSTRAINT "CHK_87b22693d09ea875ae61bb7e3a" CHECK ("key_source" IN ('platform', 'own')),
                CONSTRAINT "CHK_30eb0aa9921f74c38f48e95f59" CHECK ("status" IN ('ok', 'error')),
                CONSTRAINT "PK_7f42670987a1de5cb209a77e925" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_b81535100ed8a29f2184b4e862" ON "ai_usage_logs" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ai_usage_logs_credential" ON "ai_usage_logs" ("credential_id", "created_at")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ai_usage_logs_source" ON "ai_usage_logs" ("key_source", "created_at")
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credentials"
            ADD CONSTRAINT "FK_2202dcf9f3ef8052d59cce4f7a7" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credentials"
            ADD CONSTRAINT "FK_1d45fe4afc5c42a6bef8f55db95" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_accounts"
            ADD CONSTRAINT "FK_381cafb85bb3eab0efb242b529b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_transactions"
            ADD CONSTRAINT "FK_cc12cfb83ad415d959afc452161" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_transactions"
            ADD CONSTRAINT "FK_778b9390205484e3b4a49f676b6" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_settings"
            ADD CONSTRAINT "FK_8c5a3c49dc100fac23618f4c1d9" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_usage_logs"
            ADD CONSTRAINT "FK_b81535100ed8a29f2184b4e862c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "ai_usage_logs" DROP CONSTRAINT "FK_b81535100ed8a29f2184b4e862c"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_settings" DROP CONSTRAINT "FK_8c5a3c49dc100fac23618f4c1d9"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_transactions" DROP CONSTRAINT "FK_778b9390205484e3b4a49f676b6"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_transactions" DROP CONSTRAINT "FK_cc12cfb83ad415d959afc452161"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credit_accounts" DROP CONSTRAINT "FK_381cafb85bb3eab0efb242b529b"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credentials" DROP CONSTRAINT "FK_1d45fe4afc5c42a6bef8f55db95"
        `);
        await queryRunner.query(`
            ALTER TABLE "ai_credentials" DROP CONSTRAINT "FK_2202dcf9f3ef8052d59cce4f7a7"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ai_usage_logs_source"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ai_usage_logs_credential"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_b81535100ed8a29f2184b4e862"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_usage_logs"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_ai_settings_scope"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_8c5a3c49dc100fac23618f4c1d"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_settings"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ai_credit_transactions_user"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_778b9390205484e3b4a49f676b"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_cc12cfb83ad415d959afc45216"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_credit_transactions"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_ai_credit_accounts_user"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_381cafb85bb3eab0efb242b529"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_credit_accounts"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_ai_credentials_active_own"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_ai_credentials_active_platform"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_1d45fe4afc5c42a6bef8f55db9"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_2202dcf9f3ef8052d59cce4f7a"
        `);
        await queryRunner.query(`
            DROP TABLE "ai_credentials"
        `);
    }

}

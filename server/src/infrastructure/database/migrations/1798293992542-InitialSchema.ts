import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798293992542 implements MigrationInterface {
    name = 'InitialSchema1798293992542'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "auth_codes" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "purpose" character varying(20) NOT NULL,
                "code_hash" character(64) NOT NULL,
                "attempts" smallint NOT NULL DEFAULT '0',
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "consumed_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "CHK_1e289a8586a7d8b9d4d0d42ff6" CHECK ("purpose" IN ('verify_email', 'reset_password')),
                CONSTRAINT "PK_b0101d71f5450e1c151191188ed" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_27ebce5f8ac14b8d0cdd2d5957" ON "auth_codes" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_4960d82fd1bada336be0b04f40" ON "auth_codes" ("user_id", "purpose")
        `);
        await queryRunner.query(`
            CREATE TABLE "households" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "name" character varying(120) NOT NULL,
                "currency" character(3) NOT NULL DEFAULT 'NGN',
                "is_sample" boolean NOT NULL DEFAULT false,
                CONSTRAINT "PK_2b1aef2640717132e9231aac756" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "user_sessions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "token_id" uuid NOT NULL,
                "previous_token_id" uuid,
                "rotated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_e93e031a5fed190d4789b6bfd83" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_e9658e959c490b0a634dfc5478" ON "user_sessions" ("user_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "sample_household_id" uuid,
                "viewing_sample" boolean NOT NULL DEFAULT false,
                "email" character varying(254) NOT NULL,
                "full_name" character varying(120) NOT NULL,
                "password_hash" character varying(100),
                "google_id" character varying(64),
                "avatar_url" character varying(500),
                "email_verified_at" TIMESTAMP WITH TIME ZONE,
                "time_zone" character varying(64) NOT NULL DEFAULT 'Africa/Lagos',
                "stale_list_days" smallint NOT NULL DEFAULT '7',
                "status" character varying(20) NOT NULL DEFAULT 'active',
                CONSTRAINT "CHK_dedc3bed9b77016699fcae3545" CHECK ("status" IN ('active', 'disabled')),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_a5a4e0571994849d6d4b868108" ON "users" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_f5def2e1c2a2896a8d38e08c72" ON "users" ("sample_household_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_users_google_id" ON "users" ("google_id")
            WHERE "google_id" IS NOT NULL
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_users_email" ON "users" ("email")
        `);
        await queryRunner.query(`
            CREATE TABLE "items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "category_id" uuid,
                "name" character varying(120) NOT NULL,
                "normalized_name" character varying(120) NOT NULL,
                "default_unit" character varying(12) NOT NULL DEFAULT 'piece',
                "created_by" uuid,
                CONSTRAINT "PK_ba5885359424c15ca6b9e79bcf6" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_91fa1cfabcad172a7bd6ef9965" ON "items" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_0c4aa809ddf5b0c6ca45d8a8e8" ON "items" ("category_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_items_name" ON "items" ("household_id", "normalized_name")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "item_categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid,
                "name" character varying(60) NOT NULL,
                "sort_order" smallint NOT NULL DEFAULT '100',
                CONSTRAINT "PK_db3359595abacbe15cf2f89c07e" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_21cb0796a0aa2a6d10398ab142" ON "item_categories" ("household_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_item_categories_name" ON "item_categories" ("household_id", "name")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "idempotency_keys" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "key" character varying(100) NOT NULL,
                "request_hash" character(64) NOT NULL,
                "status_code" smallint,
                "response" jsonb,
                CONSTRAINT "PK_8ad20779ad0411107a56e53d0f6" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_4d2181624ba2d61e76a0717519" ON "idempotency_keys" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_5e72f040fdc5efc8eef52a388c" ON "idempotency_keys" ("created_at")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_idempotency_user_key" ON "idempotency_keys" ("user_id", "key")
        `);
        await queryRunner.query(`
            CREATE TABLE "household_inventories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "min_quantity" numeric(12, 3),
                "status" character varying(12) NOT NULL,
                "flagged_low" boolean NOT NULL DEFAULT false,
                "status_since" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "last_restocked_at" TIMESTAMP WITH TIME ZONE,
                "note" character varying(300),
                "created_by" uuid,
                CONSTRAINT "CHK_332a2bdfb72c4489d70763c5a5" CHECK (
                    "status" IN ('in_stock', 'running_low', 'finished')
                ),
                CONSTRAINT "CHK_6b10740be78032c05a7812314e" CHECK (
                    "min_quantity" IS NULL
                    OR "min_quantity" >= 0
                ),
                CONSTRAINT "CHK_59015963b02a75863466c2a6f9" CHECK ("quantity" >= 0),
                CONSTRAINT "PK_c709926b05b609313b63f6aba17" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ced6334ac8144dd53778d9dd69" ON "household_inventories" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_a820c988a03a018573664fc43c" ON "household_inventories" ("item_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_162fc2e3f7c816b1e59ded04f8" ON "household_inventories" ("household_id", "status")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_household_inventories_item" ON "household_inventories" ("household_id", "item_id")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "inventory_transactions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "household_id" uuid NOT NULL,
                "inventory_id" uuid NOT NULL,
                "kind" character varying(12) NOT NULL,
                "quantity_change" numeric(12, 3) NOT NULL,
                "quantity_after" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "status_after" character varying(12) NOT NULL,
                "trip_item_id" uuid,
                "note" character varying(300),
                "created_by" uuid,
                CONSTRAINT "CHK_94bd393e022394fd067dc52a1a" CHECK (
                    "kind" IN (
                        'initial',
                        'restock',
                        'purchase',
                        'use',
                        'adjust',
                        'flag_low',
                        'finish',
                        'remove'
                    )
                ),
                CONSTRAINT "PK_9b7144851f08f9eededde7edd42" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_0ad9f906ff61d7db0395d1866e" ON "inventory_transactions" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_f0ece5f39fcf22fcbe0c69e0c1" ON "inventory_transactions" ("inventory_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_04a95d4c07aceaea9e275f2258" ON "inventory_transactions" ("trip_item_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8f3fd4c00e5434b1791e7262ad" ON "inventory_transactions" ("inventory_id", "created_at")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_47756d502a75c7920a67b92e57" ON "inventory_transactions" ("household_id", "created_at")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_lists" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "market_id" uuid,
                "name" character varying(120) NOT NULL,
                "status" character varying(12) NOT NULL DEFAULT 'active',
                "planned_for" date,
                "notes" character varying(500),
                "completed_at" TIMESTAMP WITH TIME ZONE,
                "created_by" uuid,
                CONSTRAINT "CHK_1e1a6c4e6eb6586f71c4390d2b" CHECK ("status" IN ('active', 'completed')),
                CONSTRAINT "PK_9289ace7dd5e768d65290f3f9de" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_0a36395aa81e47968f6f5a98f6" ON "shopping_lists" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9230bae8c24634bd0428b1d5cd" ON "shopping_lists" ("market_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_66960c026567d7e41161b2d6ed" ON "shopping_lists" ("household_id", "status", "created_at")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_list_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "list_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "priority" character varying(10) NOT NULL DEFAULT 'normal',
                "source" character varying(12) NOT NULL DEFAULT 'manual',
                "note" character varying(300),
                "purchased_at" TIMESTAMP WITH TIME ZONE,
                "purchased_quantity" numeric(12, 3),
                "purchased_unit" character varying(12),
                "total_price" numeric(14, 2),
                "stale_notified_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "CHK_9079f85daf8733703964604298" CHECK (
                    ("purchased_at" IS NULL) = ("purchased_quantity" IS NULL)
                ),
                CONSTRAINT "CHK_7bdbf1ba35e102a4dab03fb6d8" CHECK (
                    "source" IN (
                        'manual',
                        'meal',
                        'inventory',
                        'suggestion',
                        'history'
                    )
                ),
                CONSTRAINT "CHK_c315522f93a59b520bc31f9fca" CHECK ("priority" IN ('low', 'normal', 'high')),
                CONSTRAINT "CHK_82aba0f21c5a532576af45c2a8" CHECK ("quantity" > 0),
                CONSTRAINT "PK_043c112c02fdc1c39fbd619fadb" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_caeede64de0c13c6dd9d3d945c" ON "shopping_list_items" ("list_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_624c38c05c5043cb2030813b92" ON "shopping_list_items" ("item_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_shopping_list_items_stale" ON "shopping_list_items" ("created_at")
            WHERE "purchased_at" IS NULL
                AND "stale_notified_at" IS NULL
                AND "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_shopping_list_items_pending" ON "shopping_list_items" ("list_id", "item_id", "unit")
            WHERE "purchased_at" IS NULL
                AND "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "markets" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "name" character varying(120) NOT NULL,
                "normalized_name" character varying(120) NOT NULL,
                "kind" character varying(20) NOT NULL DEFAULT 'open_market',
                "location" character varying(200),
                "description" character varying(500),
                "created_by" uuid,
                CONSTRAINT "CHK_c376fd2166b7910db40822aea1" CHECK (
                    "kind" IN (
                        'open_market',
                        'shop',
                        'supermarket',
                        'online',
                        'other'
                    )
                ),
                CONSTRAINT "PK_dda44129b32f21ae9f1c28dcf99" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_e0621abd4445f7bc3095aabc97" ON "markets" ("household_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_markets_name" ON "markets" ("household_id", "normalized_name")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "meals" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "name" character varying(120) NOT NULL,
                "normalized_name" character varying(120) NOT NULL,
                "description" character varying(1000),
                "servings" smallint NOT NULL DEFAULT '4',
                "is_favourite" boolean NOT NULL DEFAULT false,
                "times_planned" integer NOT NULL DEFAULT '0',
                "last_planned_at" TIMESTAMP WITH TIME ZONE,
                "created_by" uuid,
                CONSTRAINT "PK_e6f830ac9b463433b58ad6f1a59" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ce250163223d2958e24bd6a7ba" ON "meals" ("household_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_meals_name" ON "meals" ("household_id", "normalized_name")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "meal_ingredients" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "meal_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "note" character varying(200),
                "sort_order" smallint NOT NULL DEFAULT '0',
                CONSTRAINT "CHK_51b49d86fc0edb92149d01619e" CHECK ("quantity" > 0),
                CONSTRAINT "PK_d74c701d219b7fb9704f63b4f2f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_75a8ec6f2533cdc8788a26a950" ON "meal_ingredients" ("meal_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_49290a0c881335c900c8ea93e6" ON "meal_ingredients" ("item_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_meal_ingredients_item" ON "meal_ingredients" ("meal_id", "item_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "notification_deliveries" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "notification_id" uuid NOT NULL,
                "status" character varying(10) NOT NULL DEFAULT 'pending',
                "attempts" smallint NOT NULL DEFAULT '0',
                "next_attempt_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "sent_at" TIMESTAMP WITH TIME ZONE,
                "last_error" character varying(300),
                CONSTRAINT "CHK_cb37292d8d6cf3ff805416a659" CHECK (
                    "status" IN ('pending', 'sent', 'failed', 'cancelled')
                ),
                CONSTRAINT "PK_81daeff81f237bd384f7cfc4a4c" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_435486b970fffc3e33a7450ee9" ON "notification_deliveries" ("notification_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_notification_deliveries_due" ON "notification_deliveries" ("next_attempt_at")
            WHERE "status" = 'pending'
        `);
        await queryRunner.query(`
            CREATE TABLE "notifications" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "type" character varying(40) NOT NULL,
                "title" character varying(200) NOT NULL,
                "body" character varying(500) NOT NULL,
                "link_path" character varying(200),
                "item_id" uuid,
                "dedupe_key" character varying(160) NOT NULL,
                "surface_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "read_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9a8a82462cab47c73d25f49261" ON "notifications" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_6450ffc1a43e3ae447350a4fe1" ON "notifications" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ca5c0b05ad5c14bfa63150273d" ON "notifications" ("item_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_31dc2bb8e3847d6595fbb9218e" ON "notifications" ("user_id", "household_id", "surface_at")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_notifications_dedupe" ON "notifications" ("user_id", "dedupe_key")
        `);
        await queryRunner.query(`
            CREATE TABLE "notification_preferences" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" uuid NOT NULL,
                "type" character varying(40) NOT NULL,
                "in_app" boolean NOT NULL DEFAULT true,
                "email" boolean NOT NULL DEFAULT false,
                CONSTRAINT "PK_e94e2b543f2f218ee68e4f4fad2" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_64c90edc7310c6be7c10c96f67" ON "notification_preferences" ("user_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_notification_preferences" ON "notification_preferences" ("user_id", "type")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_reminders" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "shopping_list_id" uuid,
                "title" character varying(160) NOT NULL,
                "remind_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "repeat" character varying(12) NOT NULL DEFAULT 'none',
                "status" character varying(10) NOT NULL DEFAULT 'pending',
                CONSTRAINT "CHK_9f2db0624d3183694f6cd186fc" CHECK (
                    "repeat" IN ('none', 'weekly', 'fortnightly', 'monthly')
                ),
                CONSTRAINT "CHK_d13981954e9d0003db24b324e7" CHECK ("status" IN ('pending', 'done')),
                CONSTRAINT "PK_e68f8f286e0c451f5ab2577c156" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_54db7930ce07fb1e5070bb7f05" ON "shopping_reminders" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_5a6a321f72de0cda77077c723a" ON "shopping_reminders" ("user_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_04cac6682ee6e90d9580abbf36" ON "shopping_reminders" ("shopping_list_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_shopping_reminders_due" ON "shopping_reminders" ("remind_at")
            WHERE "status" = 'pending'
                AND "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "price_history" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "household_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "market_id" uuid NOT NULL,
                "trip_item_id" uuid NOT NULL,
                "purchased_on" date NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "total_price" numeric(14, 2) NOT NULL,
                "base_unit" character varying(12) NOT NULL,
                "base_unit_price" numeric(16, 4) NOT NULL,
                "recorded_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "superseded_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "CHK_5eeee6fdd40b87820ff2474a28" CHECK (
                    "quantity" > 0
                    AND "total_price" >= 0
                ),
                CONSTRAINT "PK_e41e25472373d4b574b153229e9" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_b2b33002e22f6c052ceb44e31b" ON "price_history" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_016737e0cbc90cffd74b0492d9" ON "price_history" ("item_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_1529b1b2b6c6d4ccf23cfd5c97" ON "price_history" ("market_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9c7cc1aceab64fc133d7456366" ON "price_history" ("trip_item_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_price_history_live_line" ON "price_history" ("trip_item_id")
            WHERE "superseded_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_price_history_item" ON "price_history" (
                "household_id",
                "item_id",
                "base_unit",
                "purchased_on"
            )
            WHERE "superseded_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_trips" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "household_id" uuid NOT NULL,
                "market_id" uuid NOT NULL,
                "market_name" character varying(120) NOT NULL,
                "shopping_list_id" uuid,
                "shopped_on" date NOT NULL,
                "currency" character(3) NOT NULL,
                "notes" character varying(1000),
                "created_by" uuid,
                CONSTRAINT "PK_e2fd0333cdfff7e97654057ea0e" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8aae65cd17f58a48c115771565" ON "shopping_trips" ("household_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_856b8a9e336c94f50926207189" ON "shopping_trips" ("market_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_c5e269966895f8a3d83417da39" ON "shopping_trips" ("shopping_list_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_shopping_trips_list" ON "shopping_trips" ("shopping_list_id")
            WHERE "shopping_list_id" IS NOT NULL
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_9069a5421586376194e241545e" ON "shopping_trips" ("household_id", "shopped_on")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "trip_id" uuid NOT NULL,
                "item_id" uuid NOT NULL,
                "item_name" character varying(120) NOT NULL,
                "quantity" numeric(12, 3) NOT NULL,
                "unit" character varying(12) NOT NULL,
                "total_price" numeric(14, 2),
                "original_quantity" numeric(12, 3) NOT NULL,
                "original_unit" character varying(12) NOT NULL,
                "original_total_price" numeric(14, 2),
                "corrected_at" TIMESTAMP WITH TIME ZONE,
                "voided_at" TIMESTAMP WITH TIME ZONE,
                "stocked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "CHK_e343e1e3f463afe69278bc12ed" CHECK (
                    "total_price" IS NULL
                    OR "total_price" >= 0
                ),
                CONSTRAINT "CHK_8f72c4862be581d1856208fe7e" CHECK (
                    "quantity" > 0
                    AND "original_quantity" > 0
                ),
                CONSTRAINT "PK_39c9ab5be3bf5ab31df71ea8554" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_baabf39c70418818f710afba1b" ON "shopping_trip_items" ("trip_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ea4ed89cb54506f4d9035d57b4" ON "shopping_trip_items" ("item_id")
        `);
        await queryRunner.query(`
            CREATE TABLE "shopping_trip_corrections" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "trip_id" uuid NOT NULL,
                "trip_item_id" uuid,
                "before" jsonb NOT NULL,
                "after" jsonb NOT NULL,
                "reason" character varying(300),
                "created_by" uuid,
                CONSTRAINT "PK_370b3670cc84a0c1ff35f711206" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_7da524367b92973ac20621af7b" ON "shopping_trip_corrections" ("trip_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_245c333a34d3f72b077f0064a5" ON "shopping_trip_corrections" ("trip_item_id")
        `);
        await queryRunner.query(`
            ALTER TABLE "auth_codes"
            ADD CONSTRAINT "FK_27ebce5f8ac14b8d0cdd2d59577" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "user_sessions"
            ADD CONSTRAINT "FK_e9658e959c490b0a634dfc54783" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "FK_a5a4e0571994849d6d4b8681089" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "FK_f5def2e1c2a2896a8d38e08c72b" FOREIGN KEY ("sample_household_id") REFERENCES "households"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "items"
            ADD CONSTRAINT "FK_91fa1cfabcad172a7bd6ef9965d" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "items"
            ADD CONSTRAINT "FK_0c4aa809ddf5b0c6ca45d8a8e80" FOREIGN KEY ("category_id") REFERENCES "item_categories"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "item_categories"
            ADD CONSTRAINT "FK_21cb0796a0aa2a6d10398ab1421" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "idempotency_keys"
            ADD CONSTRAINT "FK_4d2181624ba2d61e76a07175198" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "household_inventories"
            ADD CONSTRAINT "FK_ced6334ac8144dd53778d9dd696" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "household_inventories"
            ADD CONSTRAINT "FK_a820c988a03a018573664fc43c6" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions"
            ADD CONSTRAINT "FK_0ad9f906ff61d7db0395d1866e8" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions"
            ADD CONSTRAINT "FK_f0ece5f39fcf22fcbe0c69e0c1d" FOREIGN KEY ("inventory_id") REFERENCES "household_inventories"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions"
            ADD CONSTRAINT "FK_04a95d4c07aceaea9e275f22581" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_lists"
            ADD CONSTRAINT "FK_0a36395aa81e47968f6f5a98f69" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_lists"
            ADD CONSTRAINT "FK_9230bae8c24634bd0428b1d5cd0" FOREIGN KEY ("market_id") REFERENCES "markets"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_list_items"
            ADD CONSTRAINT "FK_caeede64de0c13c6dd9d3d945cc" FOREIGN KEY ("list_id") REFERENCES "shopping_lists"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_list_items"
            ADD CONSTRAINT "FK_624c38c05c5043cb2030813b921" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "markets"
            ADD CONSTRAINT "FK_e0621abd4445f7bc3095aabc97d" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "meals"
            ADD CONSTRAINT "FK_ce250163223d2958e24bd6a7ba6" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_ingredients"
            ADD CONSTRAINT "FK_75a8ec6f2533cdc8788a26a9508" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_ingredients"
            ADD CONSTRAINT "FK_49290a0c881335c900c8ea93e6a" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_deliveries"
            ADD CONSTRAINT "FK_435486b970fffc3e33a7450ee97" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_6450ffc1a43e3ae447350a4fe1a" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_ca5c0b05ad5c14bfa63150273d2" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_preferences"
            ADD CONSTRAINT "FK_64c90edc7310c6be7c10c96f675" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders"
            ADD CONSTRAINT "FK_54db7930ce07fb1e5070bb7f05c" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders"
            ADD CONSTRAINT "FK_5a6a321f72de0cda77077c723a0" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders"
            ADD CONSTRAINT "FK_04cac6682ee6e90d9580abbf369" FOREIGN KEY ("shopping_list_id") REFERENCES "shopping_lists"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history"
            ADD CONSTRAINT "FK_b2b33002e22f6c052ceb44e31bf" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history"
            ADD CONSTRAINT "FK_016737e0cbc90cffd74b0492d98" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history"
            ADD CONSTRAINT "FK_1529b1b2b6c6d4ccf23cfd5c979" FOREIGN KEY ("market_id") REFERENCES "markets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history"
            ADD CONSTRAINT "FK_9c7cc1aceab64fc133d7456366c" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips"
            ADD CONSTRAINT "FK_8aae65cd17f58a48c1157715658" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips"
            ADD CONSTRAINT "FK_856b8a9e336c94f50926207189d" FOREIGN KEY ("market_id") REFERENCES "markets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips"
            ADD CONSTRAINT "FK_c5e269966895f8a3d83417da396" FOREIGN KEY ("shopping_list_id") REFERENCES "shopping_lists"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items"
            ADD CONSTRAINT "FK_baabf39c70418818f710afba1b9" FOREIGN KEY ("trip_id") REFERENCES "shopping_trips"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items"
            ADD CONSTRAINT "FK_ea4ed89cb54506f4d9035d57b49" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_corrections"
            ADD CONSTRAINT "FK_7da524367b92973ac20621af7b1" FOREIGN KEY ("trip_id") REFERENCES "shopping_trips"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_corrections"
            ADD CONSTRAINT "FK_245c333a34d3f72b077f0064a53" FOREIGN KEY ("trip_item_id") REFERENCES "shopping_trip_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);

        // Built-in categories (household_id null): every household sees them.
        await queryRunner.query(`
            INSERT INTO "item_categories" ("name", "sort_order")
            VALUES ('Foodstuff', 10), ('Meat & Fish', 20), ('Vegetables', 30), ('Fruits', 40), ('Spices & Seasoning', 50), ('Oils', 60), ('Dairy & Eggs', 70), ('Drinks', 80), ('Bakery & Snacks', 90), ('Household Items', 100), ('Toiletries', 110), ('Baby & Kids', 120), ('Other', 130)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_corrections" DROP CONSTRAINT "FK_245c333a34d3f72b077f0064a53"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_corrections" DROP CONSTRAINT "FK_7da524367b92973ac20621af7b1"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items" DROP CONSTRAINT "FK_ea4ed89cb54506f4d9035d57b49"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trip_items" DROP CONSTRAINT "FK_baabf39c70418818f710afba1b9"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips" DROP CONSTRAINT "FK_c5e269966895f8a3d83417da396"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips" DROP CONSTRAINT "FK_856b8a9e336c94f50926207189d"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_trips" DROP CONSTRAINT "FK_8aae65cd17f58a48c1157715658"
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history" DROP CONSTRAINT "FK_9c7cc1aceab64fc133d7456366c"
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history" DROP CONSTRAINT "FK_1529b1b2b6c6d4ccf23cfd5c979"
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history" DROP CONSTRAINT "FK_016737e0cbc90cffd74b0492d98"
        `);
        await queryRunner.query(`
            ALTER TABLE "price_history" DROP CONSTRAINT "FK_b2b33002e22f6c052ceb44e31bf"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders" DROP CONSTRAINT "FK_04cac6682ee6e90d9580abbf369"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders" DROP CONSTRAINT "FK_5a6a321f72de0cda77077c723a0"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_reminders" DROP CONSTRAINT "FK_54db7930ce07fb1e5070bb7f05c"
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_preferences" DROP CONSTRAINT "FK_64c90edc7310c6be7c10c96f675"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_ca5c0b05ad5c14bfa63150273d2"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_6450ffc1a43e3ae447350a4fe1a"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_9a8a82462cab47c73d25f49261f"
        `);
        await queryRunner.query(`
            ALTER TABLE "notification_deliveries" DROP CONSTRAINT "FK_435486b970fffc3e33a7450ee97"
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_ingredients" DROP CONSTRAINT "FK_49290a0c881335c900c8ea93e6a"
        `);
        await queryRunner.query(`
            ALTER TABLE "meal_ingredients" DROP CONSTRAINT "FK_75a8ec6f2533cdc8788a26a9508"
        `);
        await queryRunner.query(`
            ALTER TABLE "meals" DROP CONSTRAINT "FK_ce250163223d2958e24bd6a7ba6"
        `);
        await queryRunner.query(`
            ALTER TABLE "markets" DROP CONSTRAINT "FK_e0621abd4445f7bc3095aabc97d"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_list_items" DROP CONSTRAINT "FK_624c38c05c5043cb2030813b921"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_list_items" DROP CONSTRAINT "FK_caeede64de0c13c6dd9d3d945cc"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_lists" DROP CONSTRAINT "FK_9230bae8c24634bd0428b1d5cd0"
        `);
        await queryRunner.query(`
            ALTER TABLE "shopping_lists" DROP CONSTRAINT "FK_0a36395aa81e47968f6f5a98f69"
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions" DROP CONSTRAINT "FK_04a95d4c07aceaea9e275f22581"
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions" DROP CONSTRAINT "FK_f0ece5f39fcf22fcbe0c69e0c1d"
        `);
        await queryRunner.query(`
            ALTER TABLE "inventory_transactions" DROP CONSTRAINT "FK_0ad9f906ff61d7db0395d1866e8"
        `);
        await queryRunner.query(`
            ALTER TABLE "household_inventories" DROP CONSTRAINT "FK_a820c988a03a018573664fc43c6"
        `);
        await queryRunner.query(`
            ALTER TABLE "household_inventories" DROP CONSTRAINT "FK_ced6334ac8144dd53778d9dd696"
        `);
        await queryRunner.query(`
            ALTER TABLE "idempotency_keys" DROP CONSTRAINT "FK_4d2181624ba2d61e76a07175198"
        `);
        await queryRunner.query(`
            ALTER TABLE "item_categories" DROP CONSTRAINT "FK_21cb0796a0aa2a6d10398ab1421"
        `);
        await queryRunner.query(`
            ALTER TABLE "items" DROP CONSTRAINT "FK_0c4aa809ddf5b0c6ca45d8a8e80"
        `);
        await queryRunner.query(`
            ALTER TABLE "items" DROP CONSTRAINT "FK_91fa1cfabcad172a7bd6ef9965d"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "FK_f5def2e1c2a2896a8d38e08c72b"
        `);
        await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "FK_a5a4e0571994849d6d4b8681089"
        `);
        await queryRunner.query(`
            ALTER TABLE "user_sessions" DROP CONSTRAINT "FK_e9658e959c490b0a634dfc54783"
        `);
        await queryRunner.query(`
            ALTER TABLE "auth_codes" DROP CONSTRAINT "FK_27ebce5f8ac14b8d0cdd2d59577"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_245c333a34d3f72b077f0064a5"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_7da524367b92973ac20621af7b"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_corrections"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ea4ed89cb54506f4d9035d57b4"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_baabf39c70418818f710afba1b"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trip_items"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9069a5421586376194e241545e"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_shopping_trips_list"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_c5e269966895f8a3d83417da39"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_856b8a9e336c94f50926207189"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_8aae65cd17f58a48c115771565"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_trips"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_price_history_item"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_price_history_live_line"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9c7cc1aceab64fc133d7456366"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_1529b1b2b6c6d4ccf23cfd5c97"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_016737e0cbc90cffd74b0492d9"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_b2b33002e22f6c052ceb44e31b"
        `);
        await queryRunner.query(`
            DROP TABLE "price_history"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_shopping_reminders_due"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_04cac6682ee6e90d9580abbf36"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_5a6a321f72de0cda77077c723a"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_54db7930ce07fb1e5070bb7f05"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_reminders"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_notification_preferences"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_64c90edc7310c6be7c10c96f67"
        `);
        await queryRunner.query(`
            DROP TABLE "notification_preferences"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_notifications_dedupe"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_31dc2bb8e3847d6595fbb9218e"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ca5c0b05ad5c14bfa63150273d"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_6450ffc1a43e3ae447350a4fe1"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9a8a82462cab47c73d25f49261"
        `);
        await queryRunner.query(`
            DROP TABLE "notifications"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_notification_deliveries_due"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_435486b970fffc3e33a7450ee9"
        `);
        await queryRunner.query(`
            DROP TABLE "notification_deliveries"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_meal_ingredients_item"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_49290a0c881335c900c8ea93e6"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_75a8ec6f2533cdc8788a26a950"
        `);
        await queryRunner.query(`
            DROP TABLE "meal_ingredients"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_meals_name"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ce250163223d2958e24bd6a7ba"
        `);
        await queryRunner.query(`
            DROP TABLE "meals"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_markets_name"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_e0621abd4445f7bc3095aabc97"
        `);
        await queryRunner.query(`
            DROP TABLE "markets"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_shopping_list_items_pending"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_shopping_list_items_stale"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_624c38c05c5043cb2030813b92"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_caeede64de0c13c6dd9d3d945c"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_list_items"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_66960c026567d7e41161b2d6ed"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_9230bae8c24634bd0428b1d5cd"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_0a36395aa81e47968f6f5a98f6"
        `);
        await queryRunner.query(`
            DROP TABLE "shopping_lists"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_47756d502a75c7920a67b92e57"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_8f3fd4c00e5434b1791e7262ad"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_04a95d4c07aceaea9e275f2258"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_f0ece5f39fcf22fcbe0c69e0c1"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_0ad9f906ff61d7db0395d1866e"
        `);
        await queryRunner.query(`
            DROP TABLE "inventory_transactions"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_household_inventories_item"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_162fc2e3f7c816b1e59ded04f8"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_a820c988a03a018573664fc43c"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_ced6334ac8144dd53778d9dd69"
        `);
        await queryRunner.query(`
            DROP TABLE "household_inventories"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_idempotency_user_key"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_5e72f040fdc5efc8eef52a388c"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_4d2181624ba2d61e76a0717519"
        `);
        await queryRunner.query(`
            DROP TABLE "idempotency_keys"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_item_categories_name"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_21cb0796a0aa2a6d10398ab142"
        `);
        await queryRunner.query(`
            DROP TABLE "item_categories"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_items_name"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_0c4aa809ddf5b0c6ca45d8a8e8"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_91fa1cfabcad172a7bd6ef9965"
        `);
        await queryRunner.query(`
            DROP TABLE "items"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_users_email"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."UQ_users_google_id"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_f5def2e1c2a2896a8d38e08c72"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_a5a4e0571994849d6d4b868108"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_e9658e959c490b0a634dfc5478"
        `);
        await queryRunner.query(`
            DROP TABLE "user_sessions"
        `);
        await queryRunner.query(`
            DROP TABLE "households"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_4960d82fd1bada336be0b04f40"
        `);
        await queryRunner.query(`
            DROP INDEX "household_inventory"."IDX_27ebce5f8ac14b8d0cdd2d5957"
        `);
        await queryRunner.query(`
            DROP TABLE "auth_codes"
        `);
    }

}

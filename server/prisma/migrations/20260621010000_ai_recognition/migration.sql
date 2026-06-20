ALTER TABLE "bird_species" ADD COLUMN "ai_class_index" INTEGER;
CREATE UNIQUE INDEX "bird_species_ai_class_index_key" ON "bird_species"("ai_class_index");

ALTER TABLE "media_assets"
  ADD COLUMN "public_id" TEXT,
  ADD COLUMN "purpose" TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN "expires_at" TIMESTAMP(3);

UPDATE "media_assets" SET "public_id" = md5(random()::text || clock_timestamp()::text || "id"::text) WHERE "public_id" IS NULL;
ALTER TABLE "media_assets" ALTER COLUMN "public_id" SET NOT NULL;
CREATE UNIQUE INDEX "media_assets_public_id_key" ON "media_assets"("public_id");

CREATE TABLE "recognition_tasks" (
  "id" TEXT NOT NULL,
  "user_id" INTEGER NOT NULL,
  "media_id" INTEGER NOT NULL,
  "observation_id" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "candidates" JSONB,
  "failure_code" TEXT,
  "model_version" TEXT,
  "retry_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "started_at" TIMESTAMP(3),
  "completed_at" TIMESTAMP(3),
  "expires_at" TIMESTAMP(3) NOT NULL,
  "confirmed_at" TIMESTAMP(3),
  CONSTRAINT "recognition_tasks_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "recognition_tasks_media_id_key" ON "recognition_tasks"("media_id");
CREATE UNIQUE INDEX "recognition_tasks_observation_id_key" ON "recognition_tasks"("observation_id");
CREATE INDEX "recognition_tasks_status_created_at_idx" ON "recognition_tasks"("status", "created_at");
CREATE INDEX "recognition_tasks_expires_at_idx" ON "recognition_tasks"("expires_at");
ALTER TABLE "recognition_tasks" ADD CONSTRAINT "recognition_tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recognition_tasks" ADD CONSTRAINT "recognition_tasks_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "recognition_tasks" ADD CONSTRAINT "recognition_tasks_observation_id_fkey" FOREIGN KEY ("observation_id") REFERENCES "observations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

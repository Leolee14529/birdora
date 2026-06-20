-- 可编辑公开资料：内部主键和 created_at 保持不变。
ALTER TABLE "users"
  ADD COLUMN "public_id" TEXT,
  ADD COLUMN "public_id_key" TEXT,
  ADD COLUMN "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "avatar_media_id" INTEGER;

UPDATE "users"
SET
  "public_id" = 'birdora-' || "id"::text,
  "public_id_key" = 'birdora-' || "id"::text,
  "joined_at" = "created_at";

ALTER TABLE "users"
  ALTER COLUMN "public_id" SET NOT NULL,
  ALTER COLUMN "public_id_key" SET NOT NULL;

CREATE UNIQUE INDEX "users_public_id_key_key" ON "users"("public_id_key");
CREATE UNIQUE INDEX "users_avatar_media_id_key" ON "users"("avatar_media_id");

ALTER TABLE "users"
  ADD CONSTRAINT "users_avatar_media_id_fkey"
  FOREIGN KEY ("avatar_media_id") REFERENCES "media_assets"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "species_photos" (
    "species_id" INTEGER NOT NULL,
    "object_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "content_hash" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "license_code" TEXT NOT NULL,
    "license_url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "species_photos_pkey" PRIMARY KEY ("species_id"),
    CONSTRAINT "species_photos_dimensions_check" CHECK (
        ("width" IS NULL OR "width" > 0) AND ("height" IS NULL OR "height" > 0)
    ),
    CONSTRAINT "species_photos_size_check" CHECK ("size" > 0),
    CONSTRAINT "species_photos_content_hash_check" CHECK ("content_hash" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT "species_photos_object_key_check" CHECK (
        "object_key" LIKE 'species/%' AND length("object_key") <= 512
    ),
    CONSTRAINT "species_photos_source_url_check" CHECK ("source_url" LIKE 'https://%'),
    CONSTRAINT "species_photos_license_url_check" CHECK ("license_url" LIKE 'https://%'),
    CONSTRAINT "species_photos_attribution_check" CHECK (
        length(btrim("author")) > 0 AND length(btrim("license_code")) > 0
    ),
    CONSTRAINT "species_photos_mime_type_check" CHECK ("mime_type" IN ('image/jpeg', 'image/png', 'image/webp'))
);

-- CreateIndex
CREATE UNIQUE INDEX "species_photos_object_key_key" ON "species_photos"("object_key");

-- CreateIndex
CREATE INDEX "species_photos_content_hash_idx" ON "species_photos"("content_hash");

-- AddForeignKey
ALTER TABLE "species_photos" ADD CONSTRAINT "species_photos_species_id_fkey"
FOREIGN KEY ("species_id") REFERENCES "bird_species"("id") ON DELETE CASCADE ON UPDATE CASCADE;

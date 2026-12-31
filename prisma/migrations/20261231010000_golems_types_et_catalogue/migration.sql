-- Golems d'âme (cœurs) et golems d'esprit (consciences), avec jusqu'à cinq
-- artefacts, symbioses, et cœurs ou consciences ; leur catalogue ; et
-- l'équipement lié à un golem.
CREATE TYPE "GolemKind" AS ENUM ('SOUL', 'SPIRIT');
CREATE TYPE "GolemPartKind" AS ENUM ('ARTEFACT', 'SYMBIOSIS', 'HEART', 'CONSCIENCE');

ALTER TABLE "Golem"
  ADD COLUMN "kind" "GolemKind" NOT NULL DEFAULT 'SOUL',
  ADD COLUMN "artefacts" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "symbioses" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "hearts" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "consciences" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Les textes déjà écrits deviennent des listes : une entrée par ligne, ou
-- entre deux « / ». Les anciennes colonnes restent, intactes.
CREATE FUNCTION pg_temp.entries(source TEXT) RETURNS TEXT[] LANGUAGE sql AS $$
  SELECT COALESCE(array_agg(trim(entry) ORDER BY position), ARRAY[]::TEXT[])
  FROM regexp_split_to_table(COALESCE(source, ''), '\s+/\s+|[\r\n]+')
    WITH ORDINALITY AS parts(entry, position)
  WHERE trim(entry) <> '';
$$;

UPDATE "Golem" SET
  "artefacts" = pg_temp.entries("artefact"),
  "symbioses" = pg_temp.entries("symbiosis"),
  "hearts" = pg_temp.entries("heart");

UPDATE "equipment_models" SET "data" = "data" || jsonb_build_object(
  'artefacts', to_jsonb(pg_temp.entries("data"->>'artefact')),
  'symbioses', to_jsonb(pg_temp.entries("data"->>'symbiosis')),
  'hearts', to_jsonb(pg_temp.entries("data"->>'heart'))
) WHERE "kind" = 'GOLEM';

-- Catalogue du MJ : vide au départ.
CREATE TABLE "golem_parts" (
    "id" TEXT NOT NULL,
    "kind" "GolemPartKind" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "golem_parts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "golem_parts_kind_name_key" ON "golem_parts"("kind", "name");

-- Un équipement est lié à un golem de la fiche ; sans lui, il reste.
ALTER TABLE "Armor" ADD COLUMN "golem_id" TEXT;
ALTER TABLE "MeleeWeapon" ADD COLUMN "golem_id" TEXT;
ALTER TABLE "RangeWeapon" ADD COLUMN "golem_id" TEXT;

ALTER TABLE "Armor" ADD CONSTRAINT "Armor_golem_id_fkey" FOREIGN KEY ("golem_id") REFERENCES "Golem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MeleeWeapon" ADD CONSTRAINT "MeleeWeapon_golem_id_fkey" FOREIGN KEY ("golem_id") REFERENCES "Golem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RangeWeapon" ADD CONSTRAINT "RangeWeapon_golem_id_fkey" FOREIGN KEY ("golem_id") REFERENCES "Golem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

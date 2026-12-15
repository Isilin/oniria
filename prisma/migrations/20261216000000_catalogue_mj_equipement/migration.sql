-- Équipement selon les tableaux du MJ (document « Générique ») : armure à
-- deux axes, valeur requise à deux mains, armes de tir aux formats du MJ,
-- catalogue d'équipement.

-- Armure : un type unique devient poids et couverture.
CREATE TYPE "ArmorWeight" AS ENUM ('LIGHT', 'MEDIUM', 'HEAVY');
CREATE TYPE "ArmorCoverage" AS ENUM ('MINIMAL', 'PARTIAL', 'INTEGRAL', 'HIGH');

ALTER TABLE "Armor"
ADD COLUMN "weight" "ArmorWeight",
ADD COLUMN "coverage" "ArmorCoverage";

-- Légère → poids léger ; Partielle → couverture partielle ; Complète →
-- couverture intégrale.
UPDATE "Armor" SET "weight" = 'LIGHT' WHERE "type" = 'LOW';
UPDATE "Armor" SET "coverage" = 'PARTIAL' WHERE "type" = 'PARTIAL';
UPDATE "Armor" SET "coverage" = 'INTEGRAL' WHERE "type" = 'FULL';

ALTER TABLE "Armor" DROP COLUMN "type";
DROP TYPE "ArmorType";

-- Arme Hybride : « For 50/30 ».
ALTER TABLE "MeleeWeapon" ADD COLUMN "prerequisite_value_alt" INTEGER;

-- Arme de tir : dégâts (« 2d10 ») et cadence (« 6/9 », « 30 - 1/3/10 ») en
-- texte. Cadence et rechargement ne font plus qu'un : « 1/3 ».
ALTER TABLE "RangeWeapon"
ALTER COLUMN "damage" SET DATA TYPE TEXT USING "damage"::text,
ALTER COLUMN "rate" SET DATA TYPE TEXT USING "rate"::text,
ADD COLUMN "range_factor" INTEGER;

UPDATE "RangeWeapon"
SET "rate" = COALESCE("rate", '-') || '/' || "reload_rate"::text
WHERE "reload_rate" IS NOT NULL;

ALTER TABLE "RangeWeapon" DROP COLUMN "reload_rate";

-- Catalogue d'équipement du MJ.
CREATE TYPE "EquipmentKind" AS ENUM ('MELEE', 'RANGE', 'ARMOR');

CREATE TABLE "equipment_models" (
    "id" TEXT NOT NULL,
    "kind" "EquipmentKind" NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "equipment_models_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "equipment_models_kind_category_name_key"
ON "equipment_models"("kind", "category", "name");

CREATE TABLE "_EquipmentModelToProperty" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_EquipmentModelToProperty_AB_pkey" PRIMARY KEY ("A","B")
);

CREATE INDEX "_EquipmentModelToProperty_B_index"
ON "_EquipmentModelToProperty"("B");

ALTER TABLE "_EquipmentModelToProperty"
ADD CONSTRAINT "_EquipmentModelToProperty_A_fkey" FOREIGN KEY ("A")
REFERENCES "equipment_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_EquipmentModelToProperty"
ADD CONSTRAINT "_EquipmentModelToProperty_B_fkey" FOREIGN KEY ("B")
REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

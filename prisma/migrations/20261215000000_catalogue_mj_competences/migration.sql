-- Catalogue de compétences aligné sur les documents du MJ (déc. 2026).
--
-- 1. Les prérequis passent de la relation implicite `_SkillDependencies`
--    (« l'un ou l'autre ») à `skill_prerequisites`, par groupes : il faut
--    une compétence acquise dans chaque groupe. Les prérequis existants sont
--    recopiés dans le groupe 0 : leur sens ne change pas.
-- 2. Champs des techniques (type, condition, effet) et prérequis narratif.
-- 3. Corrections du catalogue : renommages et déplacements, faits ici pour
--    que les compétences déjà acquises suivent (le seed ne renomme pas). Le
--    seed complète ensuite descriptions, techniques et prérequis.

-- AlterTable
ALTER TABLE "Skill" ADD COLUMN "action" TEXT,
ADD COLUMN "condition" TEXT,
ADD COLUMN "effect" TEXT,
ADD COLUMN "requirement" TEXT;

-- CreateTable
CREATE TABLE "skill_prerequisites" (
    "skill_id" TEXT NOT NULL,
    "prerequisite_id" TEXT NOT NULL,
    "group" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "skill_prerequisites_pkey" PRIMARY KEY ("skill_id","prerequisite_id")
);

-- CreateIndex
CREATE INDEX "skill_prerequisites_prerequisite_id_idx" ON "skill_prerequisites"("prerequisite_id");

-- AddForeignKey
ALTER TABLE "skill_prerequisites" ADD CONSTRAINT "skill_prerequisites_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_prerequisites" ADD CONSTRAINT "skill_prerequisites_prerequisite_id_fkey" FOREIGN KEY ("prerequisite_id") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prérequis existants : A est le prérequis, B la compétence qui l'exige.
INSERT INTO "skill_prerequisites" ("skill_id", "prerequisite_id", "group")
SELECT "B", "A", 0 FROM "_SkillDependencies";

-- DropForeignKey
ALTER TABLE "_SkillDependencies" DROP CONSTRAINT "_SkillDependencies_A_fkey";

-- DropForeignKey
ALTER TABLE "_SkillDependencies" DROP CONSTRAINT "_SkillDependencies_B_fkey";

-- DropTable
DROP TABLE "_SkillDependencies";

-- Armes blanches : les bases Une main et Deux mains et leurs principes
-- étaient rangés dans la catégorie Lutte.
UPDATE "Skill" s SET "category" = 'Armes blanches'
WHERE s."type" = 'MARTIAL' AND s."category" = 'Lutte' AND (
  s."name" IN ('Une main', 'Deux mains')
  OR EXISTS (
    SELECT 1 FROM "skill_prerequisites" p
    JOIN "Skill" b ON b."id" = p."prerequisite_id"
    WHERE p."skill_id" = s."id"
      AND b."category" = 'Lutte'
      AND b."name" IN ('Une main', 'Deux mains')
  )
);

-- Renommages : (catégorie, ancien nom, nouveau nom). Une compétence n'est
-- renommée que si le nouveau nom est libre dans sa catégorie.
UPDATE "Skill" s SET "name" = r.new_name
FROM (VALUES
  ('Art', 'Théatre', 'Théâtre'),
  ('Art', 'Registre [Théatre]', 'Registre [Théâtre]'),
  ('Art', 'Œuvre [Théatre]', 'Œuvre [Théâtre]'),
  ('Médecine', 'Maladie', 'Maladies'),
  ('Artisanat', 'Alliage', 'Alliages'),
  ('Armes à projectiles', 'Automatique', 'Automatiques'),
  ('Armes à projectiles', 'Automatique [énergie]', 'Automatiques [énergie]'),
  -- Incantation : la version du MJ remplace l'ancienne, ligne à ligne.
  ('Incantation', 'Canaliser', 'Percevoir'),
  ('Incantation', 'Attacher', 'Libérer'),
  ('Incantation', 'Charger', 'Retenir'),
  ('Incantation', 'Phaser', 'Compiler')
) AS r(category, old_name, new_name)
WHERE s."category" = r.category
  AND s."name" = r.old_name
  AND NOT EXISTS (
    SELECT 1 FROM "Skill" o WHERE o."category" = r.category AND o."name" = r.new_name
  );

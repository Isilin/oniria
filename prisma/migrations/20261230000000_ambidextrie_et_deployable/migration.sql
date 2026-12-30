-- Deux corrections du catalogue demandées par le MJ. En production le seed ne
-- repasse pas : elles se font ici, sans toucher à ses autres changements.

-- 1. Les techniques « Génériques à deux armes » passent sous Ambidextrie.
--    Seule la catégorie change : les fiches qui les ont, et les prérequis
--    (Le ciseau, Hydre), suivent. Un nom déjà pris y reste à sa place.
UPDATE "Skill" s SET "category" = 'Ambidextrie'
WHERE s."type" = 'MARTIAL'
  AND s."category" = 'Génériques à deux armes'
  AND NOT EXISTS (
    SELECT 1 FROM "Skill" o
    WHERE o."category" = 'Ambidextrie' AND o."name" = s."name"
  );

-- 2. La propriété d'équipement « Déployable », sauf si le MJ l'a déjà créée.
INSERT INTO "Property" ("id", "name")
SELECT gen_random_uuid()::text, 'Déployable'
WHERE NOT EXISTS (
  SELECT 1 FROM "Property" WHERE "name" ILIKE 'déployable'
);

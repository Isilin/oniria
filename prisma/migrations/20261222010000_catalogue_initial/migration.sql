-- Catalogues que le MJ modifie ensuite : le démarrage ne les remplit qu'une
-- fois. Table vide ici : le prochain démarrage ajoute les modèles manquants.
CREATE TABLE "catalog_seeds" (
    "name" TEXT NOT NULL,
    "seeded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_seeds_pkey" PRIMARY KEY ("name")
);

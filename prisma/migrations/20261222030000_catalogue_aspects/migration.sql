-- Aspects proposés par le MJ pour le champ « Aspect » de la fiche, qui reste
-- un texte libre.
CREATE TABLE "aspects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "aspects_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "aspects_name_key" ON "aspects"("name");

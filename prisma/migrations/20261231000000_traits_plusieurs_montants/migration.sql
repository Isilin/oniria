-- Un trait peut avoir plusieurs montants, qui valent tous : « -1/+2 ».
ALTER TABLE "Trait" ADD COLUMN "balances" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- Le montant existant est recopié ; l'ancienne colonne reste, intacte.
UPDATE "Trait" SET "balances" = ARRAY["balance"] WHERE "balance" IS NOT NULL;

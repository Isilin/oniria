-- Tables aléatoires du MJ (rencontres, butin…), réservées aux MJ. Seulement
-- des ajouts : rien d'existant ne change.
CREATE TABLE "random_tables" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL,
    "die" INTEGER NOT NULL,

    CONSTRAINT "random_tables_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "random_table_entries" (
    "table_id" TEXT NOT NULL,
    "last" INTEGER NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "target_id" TEXT,

    CONSTRAINT "random_table_entries_pkey" PRIMARY KEY ("table_id","last")
);

CREATE UNIQUE INDEX "random_tables_category_name_key" ON "random_tables"("category", "name");

CREATE INDEX "random_table_entries_target_id_idx" ON "random_table_entries"("target_id");

ALTER TABLE "random_table_entries" ADD CONSTRAINT "random_table_entries_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "random_tables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "random_table_entries" ADD CONSTRAINT "random_table_entries_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "random_tables"("id") ON DELETE SET NULL ON UPDATE CASCADE;

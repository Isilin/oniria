-- Fiches cachées des MJ, partageables à des joueurs ou à des tables. Les
-- fiches existantes restent visibles de tous.
ALTER TABLE "Sheet" ADD COLUMN "hidden" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "_SheetSharedUsers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SheetSharedUsers_AB_pkey" PRIMARY KEY ("A","B")
);

CREATE TABLE "_SheetSharedTeams" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_SheetSharedTeams_AB_pkey" PRIMARY KEY ("A","B")
);

CREATE INDEX "_SheetSharedUsers_B_index" ON "_SheetSharedUsers"("B");

CREATE INDEX "_SheetSharedTeams_B_index" ON "_SheetSharedTeams"("B");

ALTER TABLE "_SheetSharedUsers" ADD CONSTRAINT "_SheetSharedUsers_A_fkey" FOREIGN KEY ("A") REFERENCES "Sheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_SheetSharedUsers" ADD CONSTRAINT "_SheetSharedUsers_B_fkey" FOREIGN KEY ("B") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_SheetSharedTeams" ADD CONSTRAINT "_SheetSharedTeams_A_fkey" FOREIGN KEY ("A") REFERENCES "Sheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_SheetSharedTeams" ADD CONSTRAINT "_SheetSharedTeams_B_fkey" FOREIGN KEY ("B") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;


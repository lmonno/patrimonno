-- CreateTable
CREATE TABLE "assicurazioni" (
    "id" TEXT NOT NULL,
    "assicuratore" TEXT NOT NULL,
    "beneficiario" TEXT NOT NULL,
    "scadenza" DATE NOT NULL,
    "cosaAssicurato" TEXT NOT NULL,
    "linkDocumenti" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "assicurazioni_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "assicurazioni" ADD CONSTRAINT "assicurazioni_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable: licence document front/back support (additive, safe)
ALTER TABLE "driving_licenses" ADD COLUMN IF NOT EXISTS "documentBackUrl" TEXT;

ALTER TABLE "driving_licenses" ALTER COLUMN "fullName" DROP NOT NULL;
ALTER TABLE "driving_licenses" ALTER COLUMN "dateOfBirth" DROP NOT NULL;
ALTER TABLE "driving_licenses" ALTER COLUMN "expiryDate" DROP NOT NULL;
ALTER TABLE "driving_licenses" ALTER COLUMN "issuingDate" DROP NOT NULL;

-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('HOME', 'WORK', 'OTHER');

-- AlterTable
ALTER TABLE "addresses" ADD COLUMN     "address_type" "AddressType" NOT NULL DEFAULT 'HOME',
ADD COLUMN     "alternate_phone_number" VARCHAR(20),
ADD COLUMN     "landmark" VARCHAR(150);

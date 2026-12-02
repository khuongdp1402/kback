-- AlterTable
ALTER TABLE "Click" ADD COLUMN     "provider" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "feedNote" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "feedPublishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "affiliateCampaignId" TEXT,
ADD COLUMN     "affiliateProvider" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "zaloNotifyOptInAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "UserNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "url" TEXT,
    "readAt" TIMESTAMP(3),
    "zaloStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserNotification_userId_createdAt_idx" ON "UserNotification"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Product_feedPublishedAt_idx" ON "Product"("feedPublishedAt");

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

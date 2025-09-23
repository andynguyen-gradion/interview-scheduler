-- CreateTable
CREATE TABLE "public"."BookingLink" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "organizerUserId" TEXT NOT NULL,
    "title" TEXT,
    "durationMin" INTEGER NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "workingHours" JSONB,
    "bufferMin" INTEGER NOT NULL DEFAULT 15,
    "minLeadMin" INTEGER NOT NULL DEFAULT 60,
    "days" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Interview" (
    "id" TEXT NOT NULL,
    "organizerUserId" TEXT NOT NULL,
    "bookingLinkId" TEXT,
    "candidateName" TEXT NOT NULL,
    "candidateEmail" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'google',
    "providerEventId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'confirmed',
    "rescheduleCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Interview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BookingLink_slug_key" ON "public"."BookingLink"("slug");

-- AddForeignKey
ALTER TABLE "public"."BookingLink" ADD CONSTRAINT "BookingLink_organizerUserId_fkey" FOREIGN KEY ("organizerUserId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Interview" ADD CONSTRAINT "Interview_organizerUserId_fkey" FOREIGN KEY ("organizerUserId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Interview" ADD CONSTRAINT "Interview_bookingLinkId_fkey" FOREIGN KEY ("bookingLinkId") REFERENCES "public"."BookingLink"("id") ON DELETE SET NULL ON UPDATE CASCADE;

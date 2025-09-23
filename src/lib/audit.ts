import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export async function writeAudit(params: {
  userId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
  userAgent?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: params.metadata,
        ip: params.ip || undefined,
        userAgent: params.userAgent || undefined,
      },
    });
  } catch {}
}

export async function writeError(params: {
  message: string;
  stack?: string;
  context?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.errorLog.create({ data: { message: params.message, stack: params.stack, context: params.context } });
  } catch {}
}



import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';

interface AuditInput {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}

/** Persist an audit log entry. Never throws into the request flow. */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        metadata: input.metadata as object | undefined,
        ip: input.ip ?? null,
      },
    });
  } catch (err) {
    logger.warn('Failed to write audit log', {
      action: input.action,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

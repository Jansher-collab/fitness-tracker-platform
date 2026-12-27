import { Request, Response, NextFunction } from 'express';
import { paymentsService } from '../services/payments.service';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { NotificationsModel } from '../../notifications/models/notifications.model';
import { SubscriptionsModel } from '../../subscriptions/models/subscriptions.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, isTrainerAssignedToClient } from '../../../utils/scoping';
import { runBestEffortDbWrite } from '../../../utils/databaseErrors';

function mergePaymentMetadata(
  rawBody: Record<string, any>,
  existingMetadata: Record<string, any> = {}
) {
  const cleaned: Record<string, any> = {};
  const mergedMetadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
  };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (subKey) mergedMetadata[subKey] = value;
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(mergedMetadata, value);
    } else {
      cleaned[key] = value;
    }
  }

  return { cleaned, mergedMetadata };
}

const NON_ADMIN_PAYMENT_FIELDS = new Set(['name', 'title', 'description']);
const NON_ADMIN_PAYMENT_METADATA_FIELDS = new Set(['note', 'notes']);

/** Non-admin updates can add context, but never rewrite receipt/ledger facts. */
function buildPaymentUpdatePayload(
  rawBody: Record<string, any>,
  existingMetadata: Record<string, any> = {},
  isAdmin: boolean
) {
  if (isAdmin) return mergePaymentMetadata(rawBody, existingMetadata);

  const cleaned: Record<string, any> = {};
  const mergedMetadata: Record<string, any> = {
    ...(existingMetadata && typeof existingMetadata === 'object' ? existingMetadata : {}),
  };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (NON_ADMIN_PAYMENT_FIELDS.has(key)) {
      cleaned[key] = value;
      continue;
    }
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (subKey && NON_ADMIN_PAYMENT_METADATA_FIELDS.has(subKey)) {
        mergedMetadata[subKey] = value;
      }
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [metaKey, metaValue] of Object.entries(value)) {
        if (NON_ADMIN_PAYMENT_METADATA_FIELDS.has(metaKey)) {
          mergedMetadata[metaKey] = metaValue;
        }
      }
    }
  }

  return { cleaned, mergedMetadata };
}

export class PaymentsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query, {
        hasTrainerField: true,
        allowTrainerClientUserId: true,
      });

      if (req.query.status && req.query.status !== 'all') {
        const st = String(req.query.status).toLowerCase();
        if (st === 'settled' || st === 'completed') {
          query.status = { $in: ['completed', 'paid', 'succeeded'] };
        } else {
          query.status = req.query.status;
        }
      }
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.invoiceId': { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.payerEmail': { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.customerEmail': { $regex: String(req.query.search), $options: 'i' } },
          { 'metadata.planName': { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await paymentsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Payments records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await paymentsService.findById(id);
      await assertScopedItemAccess(req, data, { hasTrainerField: true });
      sendSuccess(res, data, 'Payments retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role === 'user') {
        throw new AppError('Forbidden: Members cannot create ledger receipts directly', 403);
      }
      if (user.role !== 'admin' && String(req.body?.status || '').toLowerCase() === 'refunded') {
        throw new AppError('Forbidden: Only administrators can issue transaction refunds', 403);
      }
      const body = { ...req.body };
      if (user.role === 'trainer') {
        body.trainerId = user.userId;
        // Trainers can only submit payout requests in pending status, never self-settle as paid/completed
        body.status = 'pending';
        if (body.userId && String(body.userId) !== user.userId) {
          const assigned = await isTrainerAssignedToClient(user.userId, String(body.userId));
          if (!assigned) {
            throw new AppError('Forbidden: Client is not assigned to this trainer', 403);
          }
        }
      }
      const data = await paymentsService.create(body);
      sendSuccess(res, data, 'Payments created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await paymentsService.findById(id);
      await assertScopedItemAccess(req, existing, { hasTrainerField: true });

      // Only admin can issue refunds — check the raw request before sanitizing.
      if (String(req.body?.status || '').toLowerCase() === 'refunded' && user.role !== 'admin') {
        throw new AppError('Forbidden: Only administrators can issue transaction refunds', 403);
      }

      const { cleaned, mergedMetadata } = buildPaymentUpdatePayload(
        req.body || {},
        (existing.metadata as Record<string, any>) || {},
        user.role === 'admin'
      );

      if (cleaned.status === 'refunded' && existing.status !== 'refunded') {
        mergedMetadata.refundedAt = mergedMetadata.refundedAt || new Date().toISOString();
      }

      const data = await paymentsService.update(id, {
        ...cleaned,
        ...(Object.keys(mergedMetadata).length > 0 ? { metadata: mergedMetadata } : {}),
      });

      if (cleaned.status === 'refunded' && existing.status !== 'refunded') {
        if (mergedMetadata.subscriptionId) {
          await runBestEffortDbWrite('refund subscription cancellation', () =>
            SubscriptionsModel.findByIdAndUpdate(
              mergedMetadata.subscriptionId,
              { $set: { status: 'cancelled' } }
            ).exec()
          );
        }
        if (existing.userId) {
          await runBestEffortDbWrite('refund notification', () =>
            NotificationsModel.create({
              userId: existing.userId,
              name: 'Transaction Refunded',
              title: `Refund processed for ${existing.title || existing.name || 'payment'}`,
              description: mergedMetadata.refundReason || 'Your payment refund has been processed by administration.',
              status: 'unread',
              metadata: { category: 'billing_refund', paymentId: id },
            })
          );
        }
        await runBestEffortDbWrite('refund activity log', () =>
          ActivityLogsModel.create({
            name: 'Transaction Refunded',
            title: `Refunded transaction ${existing.title || existing.name || id}`,
            description: mergedMetadata.refundReason || 'Issued full refund from Payment Ledger',
            status: 'active',
            metadata: {
              module: 'Payments',
              action: 'PAYMENT_REFUNDED',
              paymentId: id,
            },
          })
        );
      }

      sendSuccess(res, data, 'Payments updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      if (user.role !== 'admin') {
        throw new AppError('Forbidden: Only administrators can delete payment ledger records', 403);
      }
      const id = req.params.id as string;
      const data = await paymentsService.remove(id);
      sendSuccess(res, data, 'Payments deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const paymentsController = new PaymentsController();

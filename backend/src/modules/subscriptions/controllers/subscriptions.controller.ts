import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { subscriptionsService } from '../services/subscriptions.service';
import { PaymentsModel } from '../../payments/models/payments.model';
import { NotificationsModel } from '../../notifications/models/notifications.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';
import { runBestEffortDbWrite } from '../../../utils/databaseErrors';

function resolveTierPrice(tier: Record<string, any>, billingCycle: string): number {
  const meta = tier?.metadata || {};
  const annual = billingCycle === 'annual';
  const candidates = annual
    ? [meta.priceAnnual, meta.priceYearly, meta.price]
    : [meta.priceMonthly, meta.price, meta.amount];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0) return candidate;
    if (typeof candidate === 'string' && candidate.trim() !== '' && !Number.isNaN(Number(candidate))) {
      const parsed = Number(candidate);
      if (parsed >= 0) return parsed;
    }
  }
  return 0;
}

function isCatalogTier(record: Record<string, any>): boolean {
  return Boolean(
    record?.metadata?.isTierDefinition ||
      record?.metadata?.isPlanCatalog ||
      !record?.userId
  );
}

function currentPeriodEnd(billingCycle: 'monthly' | 'annual'): string {
  const end = new Date();
  if (billingCycle === 'annual') {
    end.setUTCFullYear(end.getUTCFullYear() + 1);
  } else {
    end.setUTCMonth(end.getUTCMonth() + 1);
  }
  return end.toISOString();
}

function generatedInvoiceId(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `PLG-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export class SubscriptionsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const andClauses: Record<string, any>[] = [];

      if (req.query.catalog === 'true') {
        andClauses.push({
          $or: [
            { 'metadata.isTierDefinition': true },
            { 'metadata.isPlanCatalog': true },
            { userId: { $exists: false } },
            { userId: null },
          ],
        });
      } else {
        const scopeClause = await applyScopedListFilter(req, query);
        if (scopeClause) andClauses.push(scopeClause);
      }

      if (req.query.status && req.query.status !== 'all') {
        query.status = req.query.status;
      }
      if (req.query.search) {
        andClauses.push({
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
          ],
        });
      }

      if (andClauses.length > 0) {
        query.$and = andClauses;
      }

      const data = await subscriptionsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Subscriptions records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await subscriptionsService.findById(id);
      const isCatalogTier =
        Boolean(data?.metadata?.isTierDefinition) ||
        Boolean(data?.metadata?.isPlanCatalog) ||
        !data?.userId;
      if (!isCatalogTier) {
        await assertScopedItemAccess(req, data);
      }
      sendSuccess(res, data, 'Subscriptions retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      const isCatalogCreate =
        Boolean(body?.metadata?.isTierDefinition) || Boolean(body?.metadata?.isPlanCatalog);

      if (isCatalogCreate && user.role !== 'admin') {
        throw new AppError('Forbidden: Only administrators can create subscription plan tiers', 403);
      }
      if (user.role !== 'admin') {
        body.userId = user.userId;
      } else if (!isCatalogCreate && !body.userId && body.metadata?.userId) {
        body.userId = body.metadata.userId;
      }

      const data = await subscriptionsService.create(body);
      sendSuccess(res, data, 'Subscriptions created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await subscriptionsService.findById(id);
      const isCatalogTier =
        Boolean(item?.metadata?.isTierDefinition) ||
        Boolean(item?.metadata?.isPlanCatalog) ||
        !item?.userId;
      if (isCatalogTier && user.role !== 'admin') {
        throw new AppError('Forbidden: Only administrators can modify plan definitions', 403);
      }
      await assertScopedItemAccess(req, item);

      const mergedMetadata: Record<string, any> = {
        ...((item.metadata as Record<string, any>) || {}),
      };
      const cleanedBody: Record<string, any> = {};
      for (const [key, value] of Object.entries(req.body || {})) {
        if (key.startsWith('metadata.')) {
          const subKey = key.slice('metadata.'.length);
          if (subKey) mergedMetadata[subKey] = value;
        } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
          Object.assign(mergedMetadata, value);
        } else {
          cleanedBody[key] = value;
        }
      }

      if (user.role !== 'admin') {
        delete cleanedBody.userId;
        delete cleanedBody.trainerId;
        delete cleanedBody.adminId;
        if (cleanedBody.status !== undefined && String(cleanedBody.status).toLowerCase() !== 'cancelled') {
          throw new AppError('Forbidden: Only administrators can activate or alter subscription status directly', 403);
        }
        for (const protectedKey of [
          'isTierDefinition',
          'isPlanCatalog',
          'planCode',
          'planName',
          'price',
          'priceMonthly',
          'priceAnnual',
          'priceYearly',
          'billingCycle',
          'subscriptionPlanId',
          'paymentId',
          'invoiceId',
          'startDate',
          'currentPeriodEnd',
        ]) {
          delete mergedMetadata[protectedKey];
        }
        const existingMeta = (item.metadata as Record<string, any>) || {};
        for (const preservedKey of [
          'planCode',
          'planName',
          'price',
          'billingCycle',
          'subscriptionPlanId',
          'paymentId',
          'invoiceId',
          'startDate',
          'currentPeriodEnd',
        ]) {
          if (existingMeta[preservedKey] !== undefined) {
            mergedMetadata[preservedKey] = existingMeta[preservedKey];
          }
        }
      }

      const payload = {
        ...cleanedBody,
        ...(Object.keys(mergedMetadata).length > 0 ? { metadata: mergedMetadata } : {}),
      };

      const data = await subscriptionsService.update(id, payload);
      sendSuccess(res, data, 'Subscriptions updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Subscribes the authenticated user to a live catalog tier. Creates both the
   * persisted membership record and its settled payment voucher in one request.
   */
  async subscribe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const tier = await subscriptionsService.findById(req.params.id as string);
      if (!isCatalogTier(tier)) {
        throw new AppError('Subscription plan not found', 404);
      }
      if (String(tier.status || '').toLowerCase() !== 'active') {
        throw new AppError('This plan tier is not currently available', 400);
      }

      const billingCycle = String(req.body?.billingCycle || 'monthly').toLowerCase() === 'annual'
        ? 'annual'
        : 'monthly';
      const price = resolveTierPrice(tier as unknown as Record<string, any>, billingCycle);
      const planName = String(tier.title || tier.name || 'Membership Plan');
      const planCode = String(tier.metadata?.planCode || '').trim().toLowerCase();

      const activeMemberships = (await subscriptionsService.findAll(
        { userId: user.userId, status: 'active' },
        { limit: 200 }
      )) as unknown as Array<Record<string, any>>;
      const duplicateActivePlan = activeMemberships.some((record) => {
        const meta = record?.metadata || {};
        const recordPlanCode = String(meta.planCode || '').trim().toLowerCase();
        const recordPlanName = String(meta.planName || record.name || record.title || '')
          .trim()
          .toLowerCase();
        const samePlan = planCode
          ? recordPlanCode === planCode
          : recordPlanName === planName.trim().toLowerCase();
        return samePlan && String(meta.billingCycle || 'monthly').toLowerCase() === billingCycle;
      });
      if (duplicateActivePlan) {
        throw new AppError('You already have an active membership for this plan and billing cycle.', 409);
      }

      // A different plan or cycle legitimately replaces the current membership.
      await subscriptionsService.updateMany(
        { userId: user.userId, status: 'active' },
        { $set: { status: 'cancelled' } }
      );

      const invoiceId = generatedInvoiceId();
      const periodEnd = currentPeriodEnd(billingCycle);
      const payment = await PaymentsModel.create({
        userId: user.userId,
        name: `${planName} Subscription`,
        title: `${planName} Subscription Payment`,
        description: `${billingCycle === 'annual' ? 'Annual' : 'Monthly'} membership subscription`,
        status: 'completed',
        metadata: {
          invoiceId,
          amount: price,
          currency: 'USD',
          gateway: 'Platform Ledger',
          type: 'subscription',
          planName,
          planCode: tier.metadata?.planCode,
          billingCycle,
          isSimulated: true,
        },
      });

      const subscription = await subscriptionsService.create({
        userId: user.userId,
        name: `${planName} - Membership`,
        title: `${planName} Membership`,
        description: tier.description || `Active ${billingCycle} membership`,
        status: 'active',
        metadata: {
          invoiceId,
          planName,
          planCode: tier.metadata?.planCode,
          price,
          currency: 'USD',
          billingCycle,
          paymentMethod: 'Platform Ledger',
          startDate: new Date().toISOString(),
          currentPeriodEnd: periodEnd,
          subscriptionPlanId: tier._id.toString(),
          paymentId: payment._id.toString(),
        },
      });

      await runBestEffortDbWrite('membership payment metadata update', () =>
        PaymentsModel.findByIdAndUpdate(
          payment._id,
          { $set: { 'metadata.subscriptionId': subscription._id.toString() } }
        ).exec()
      );

      await runBestEffortDbWrite('membership activation notification', () =>
        NotificationsModel.create({
          userId: user.userId,
          name: 'Membership Updated',
          title: `Membership activated: ${planName}`,
          description: `Your ${billingCycle} membership is now active. Ledger receipt ${invoiceId} was recorded.`,
          status: 'unread',
          metadata: {
            category: 'billing',
            invoiceId,
            subscriptionId: subscription._id.toString(),
            paymentId: payment._id.toString(),
          },
        })
      );

      sendSuccess(res, { subscription, payment }, 'Membership activated successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await subscriptionsService.findById(id);
      const isCatalogTier =
        Boolean(item?.metadata?.isTierDefinition) ||
        Boolean(item?.metadata?.isPlanCatalog) ||
        !item?.userId;
      if (isCatalogTier && user.role !== 'admin') {
        throw new AppError('Forbidden: Only administrators can delete plan definitions', 403);
      }
      await assertScopedItemAccess(req, item);
      const data = await subscriptionsService.remove(id);
      sendSuccess(res, data, 'Subscriptions deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const subscriptionsController = new SubscriptionsController();

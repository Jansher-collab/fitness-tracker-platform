import { Request, Response, NextFunction } from 'express';
import { referralsService } from '../services/referrals.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated } from '../../../utils/scoping';

const OWNERSHIP_FIELDS = ['userId', 'trainerId', 'adminId', 'inviterUserId', 'inviteeUserId'];
const SERVER_FIELDS = ['referralCode', 'rewardStatus', 'invitationStatus', 'linkedRewardId', 'status'];

export class ReferralsController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const scopeClause = await applyScopedListFilter(req, query, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
      });
      if (req.query.status) query.status = req.query.status;
      if (req.query.search) {
        const searchClause = {
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
            { referralCode: { $regex: String(req.query.search), $options: 'i' } },
          ],
        };
        if (scopeClause) query.$and = [scopeClause, searchClause];
        else Object.assign(query, searchClause);
      } else if (scopeClause) {
        Object.assign(query, scopeClause);
      }
      const data = await referralsService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Referrals records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const data = await referralsService.getSummary(user.userId);
      sendSuccess(res, data, 'Referral summary retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const data = await referralsService.findAll(
        { $or: [{ userId: user.userId }, { inviterUserId: user.userId }] },
        { limit: 200 }
      );
      sendSuccess(res, data, 'Referral history retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getInvitations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const summary = await referralsService.getSummary(user.userId);
      sendSuccess(res, summary.invitations, 'Referral invitations retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async invite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const data = await referralsService.invite(user.userId, (req.body as { email: string }).email);
      sendSuccess(res, data, 'Referral invitation recorded (email delivery configuration required)', 201);
    } catch (error) {
      next(error);
    }
  }

  async redeem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = req.body as { code: string };
      const data = await referralsService.redeem(user.userId, body.code, user.email);
      sendSuccess(res, data, 'Referral code redeemed and reward recorded as eligible', 201);
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await referralsService.findById(id);
      await assertScopedItemAccess(req, data, {
        hasTrainerField: false,
        allowTrainerClientUserId: false,
      });
      sendSuccess(res, data, 'Referrals retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body: Record<string, any> = { ...req.body };
      for (const field of OWNERSHIP_FIELDS) delete body[field];
      for (const field of SERVER_FIELDS) delete body[field];
      if (user.role !== 'admin') body.userId = user.userId;
      else if (body.userId) body.userId = body.userId;
      const data = await referralsService.create(body);
      sendSuccess(res, data, 'Referrals created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await referralsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const body: Record<string, any> = { ...req.body };
      for (const field of [...OWNERSHIP_FIELDS, ...SERVER_FIELDS]) delete body[field];
      if (body.metadata && typeof body.metadata === 'object') {
        const metadata = { ...body.metadata };
        delete metadata.referralCode;
        delete metadata.rewardStatus;
        delete metadata.referralOwner;
        body.metadata = metadata;
      }
      const data = await referralsService.update(id, body);
      sendSuccess(res, data, 'Referrals updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await referralsService.findById(id);
      await assertScopedItemAccess(req, item, { hasTrainerField: false });
      const data = await referralsService.remove(id);
      sendSuccess(res, data, 'Referrals deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const referralsController = new ReferralsController();

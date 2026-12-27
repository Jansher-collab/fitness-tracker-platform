import { Router } from 'express';
import { referralsController } from '../controllers/referrals.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import {
  createReferralsSchema,
  referralInviteSchema,
  redeemReferralSchema,
  updateReferralsSchema,
} from '../validators/referrals.validation';

export const referralsRouter = Router();

referralsRouter.use(authenticate);

referralsRouter.get('/summary', (req, res, next) => referralsController.getSummary(req, res, next));
referralsRouter.get('/history', (req, res, next) => referralsController.getHistory(req, res, next));
referralsRouter.get('/invitations', (req, res, next) => referralsController.getInvitations(req, res, next));
referralsRouter.post('/invitations', validate(referralInviteSchema), (req, res, next) =>
  referralsController.invite(req, res, next)
);
referralsRouter.post('/redeem', validate(redeemReferralSchema), (req, res, next) =>
  referralsController.redeem(req, res, next)
);
referralsRouter.get('/', (req, res, next) => referralsController.getAll(req, res, next));
referralsRouter.get('/:id', (req, res, next) => referralsController.getById(req, res, next));
referralsRouter.post('/', validate(createReferralsSchema), (req, res, next) =>
  referralsController.create(req, res, next)
);
referralsRouter.patch('/:id', validate(updateReferralsSchema), (req, res, next) =>
  referralsController.update(req, res, next)
);
referralsRouter.delete('/:id', (req, res, next) => referralsController.remove(req, res, next));

export default referralsRouter;

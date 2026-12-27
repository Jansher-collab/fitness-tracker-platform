import { Router } from 'express';
import { communityController } from '../controllers/community.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate, optionalAuthenticate } from '../../../middlewares/auth.middleware';
import { requireRole } from '../../../middlewares/role.middleware';
import {
  createCommunitySchema,
  updateCommunitySchema,
  createCommentSchema,
  reportCommunitySchema,
} from '../validators/community.validation';

export const communityRouter = Router();

communityRouter.get('/', optionalAuthenticate, (req, res, next) => communityController.getAll(req, res, next));
communityRouter.get('/following', authenticate, (req, res, next) => communityController.getFollowing(req, res, next));
communityRouter.post('/follow/:userId', authenticate, (req, res, next) => communityController.toggleFollow(req, res, next));
communityRouter.post('/:id/like', authenticate, (req, res, next) => communityController.toggleLike(req, res, next));
communityRouter.post('/:id/comments', authenticate, validate(createCommentSchema), (req, res, next) =>
  communityController.addComment(req, res, next)
);
communityRouter.post('/:id/report', authenticate, validate(reportCommunitySchema), (req, res, next) =>
  communityController.report(req, res, next)
);
communityRouter.get('/:id', optionalAuthenticate, (req, res, next) => communityController.getById(req, res, next));
communityRouter.post('/', authenticate, validate(createCommunitySchema), (req, res, next) => communityController.create(req, res, next));
communityRouter.patch('/:id/moderate', authenticate, requireRole('admin'), validate(updateCommunitySchema), (req, res, next) => communityController.moderate(req, res, next));
communityRouter.delete('/:id/moderate', authenticate, requireRole('admin'), (req, res, next) => communityController.removeModerated(req, res, next));
communityRouter.patch('/:id', authenticate, validate(updateCommunitySchema), (req, res, next) => communityController.update(req, res, next));
communityRouter.delete('/:id', authenticate, (req, res, next) => communityController.remove(req, res, next));

export default communityRouter;

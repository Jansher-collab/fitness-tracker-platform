import { randomUUID } from 'crypto';
import mongoose from 'mongoose';
import { Request, Response, NextFunction } from 'express';
import { communityService } from '../services/community.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';
import { UsersModel } from '../../users/models/users.model';

const ENGAGEMENT_KEYS = [
  'likedBy',
  'likesCount',
  'comments',
  'commentsCount',
  'isFlagged',
  'flagReason',
  'reportedBy',
  'reportedByUsers',
  'reportedAt',
];

function getMetadata(item: any): Record<string, any> {
  return item?.metadata && typeof item.metadata === 'object' ? item.metadata : {};
}

async function displayName(user: { userId: string; email: string }): Promise<string> {
  try {
    const record = await UsersModel.findById(user.userId).select('fullName name email').lean();
    return String(
      (record as any)?.fullName || (record as any)?.name || (record as any)?.email || user.email
    );
  } catch {
    return user.email;
  }
}

function requiredId(value: unknown, label: string): string {
  const id = String(value || '');
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`${label} is invalid.`, 400);
  }
  return id;
}

export class CommunityController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      const andClauses: Record<string, any>[] = [];

      if (req.query.userId) {
        query.userId = String(req.query.userId);
      }

      // Non-admin community feed excludes hidden/censored posts so moderation syncs across panels
      if (!req.user || req.user.role !== 'admin') {
        query.status = { $nin: ['hidden', 'deleted'] };
      } else if (req.query.status && req.query.status !== 'all') {
        if (req.query.status === 'flagged') {
          andClauses.push({
            $or: [{ status: 'flagged' }, { 'metadata.isFlagged': true }],
          });
        } else if (req.query.status === 'hidden') {
          andClauses.push({
            $or: [{ status: 'hidden' }, { status: 'deleted' }],
          });
        } else if (req.query.status === 'active') {
          andClauses.push({
            status: 'active',
            'metadata.isFlagged': { $ne: true },
          });
        } else {
          query.status = req.query.status;
        }
      }

      if (req.query.search) {
        andClauses.push({
          $or: [
            { name: { $regex: String(req.query.search), $options: 'i' } },
            { title: { $regex: String(req.query.search), $options: 'i' } },
            { description: { $regex: String(req.query.search), $options: 'i' } },
            { 'metadata.authorName': { $regex: String(req.query.search), $options: 'i' } },
            { 'metadata.tags': { $regex: String(req.query.search), $options: 'i' } },
          ],
        });
      }

      if (andClauses.length > 0) {
        query.$and = andClauses;
      }

      const data = await communityService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Community records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await communityService.findById(id);
      if (
        (!req.user || req.user.role !== 'admin') &&
        ['hidden', 'deleted'].includes(String(data.status || '').toLowerCase())
      ) {
        throw new AppError('Community post is not available', 404);
      }
      sendSuccess(res, data, 'Community retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getFollowing(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const record = await UsersModel.findById(user.userId).select('metadata').lean();
      const followed = Array.isArray((record as any)?.metadata?.followedUserIds)
        ? (record as any).metadata.followedUserIds.map(String)
        : [];
      sendSuccess(res, followed, 'Followed creators retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /** Stores an authenticated user's follow preference on their own profile. */
  async toggleFollow(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const targetId = requiredId(req.params.userId, 'Creator');
      if (targetId === user.userId) {
        throw new AppError('You cannot follow your own account.', 400);
      }
      if (!(await UsersModel.exists({ _id: targetId }))) {
        throw new AppError('Creator not found', 404);
      }

      const record = await UsersModel.findById(user.userId).select('metadata').lean();
      const followed = Array.isArray((record as any)?.metadata?.followedUserIds)
        ? (record as any).metadata.followedUserIds.map(String)
        : [];
      const index = followed.indexOf(targetId);
      const isFollowing = index === -1;
      if (isFollowing) followed.push(targetId);
      else followed.splice(index, 1);

      await UsersModel.findByIdAndUpdate(
        user.userId,
        { $set: { 'metadata.followedUserIds': followed } },
        { runValidators: true }
      );
      sendSuccess(res, { userId: targetId, following: isFollowing, followedUserIds: followed }, isFollowing ? 'Creator followed' : 'Creator unfollowed');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = { ...req.body };
      if (user.role !== 'admin' || !body.userId) {
        body.userId = user.userId;
      }
      const metadata = { ...(body.metadata || {}) };
      metadata.authorName = await displayName(user);
      metadata.authorId = user.userId;
      metadata.likesCount = 0;
      metadata.likedBy = [];
      metadata.comments = [];
      metadata.commentsCount = 0;
      metadata.isFlagged = false;
      delete metadata.reportedBy;
      delete metadata.reportedByUsers;
      delete metadata.reportedAt;
      const data = await communityService.create({ ...body, metadata });
      sendSuccess(res, data, 'Community created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /** Server-owned cheer toggle: counters are derived from the stored user list. */
  async toggleLike(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await communityService.findById(id);
      if (user.role !== 'admin' && ['hidden', 'deleted'].includes(String(item.status || '').toLowerCase())) {
        throw new AppError('Community post is not available', 404);
      }
      const metadata = getMetadata(item);
      const likedBy = Array.isArray(metadata.likedBy) ? metadata.likedBy.map(String) : [];
      const index = likedBy.indexOf(user.userId);
      const liked = index === -1;
      if (liked) likedBy.push(user.userId);
      else likedBy.splice(index, 1);

      const data = await communityService.update(id, {
        metadata: {
          ...metadata,
          likedBy,
          likesCount: likedBy.length,
          commentsCount: Array.isArray(metadata.comments) ? metadata.comments.length : 0,
        },
      });
      sendSuccess(res, { post: data, liked, likesCount: likedBy.length }, liked ? 'Reaction added' : 'Reaction removed');
    } catch (error) {
      next(error);
    }
  }

  /** Server-owned comment authoring; clients cannot forge author identity. */
  async addComment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const content = String(req.body?.content || '').trim();
      if (!content) {
        throw new AppError('Comment content is required.', 400);
      }
      const item = await communityService.findById(id);
      if (user.role !== 'admin' && ['hidden', 'deleted'].includes(String(item.status || '').toLowerCase())) {
        throw new AppError('Community post is not available', 404);
      }
      const metadata = getMetadata(item);
      const comments = Array.isArray(metadata.comments) ? [...metadata.comments] : [];
      const comment = {
        id: randomUUID(),
        author: await displayName(user),
        authorId: user.userId,
        content,
        createdAt: new Date().toISOString(),
      };
      comments.push(comment);
      const data = await communityService.update(id, {
        metadata: { ...metadata, comments, commentsCount: comments.length },
      });
      sendSuccess(res, { post: data, comment }, 'Comment published', 201);
    } catch (error) {
      next(error);
    }
  }

  /** Server-owned report submission; moderation state is never self-cleared. */
  async report(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const reason = String(req.body?.reason || '').trim();
      if (!reason) {
        throw new AppError('A report reason is required.', 400);
      }
      const item = await communityService.findById(id);
      if (user.role !== 'admin' && ['hidden', 'deleted'].includes(String(item.status || '').toLowerCase())) {
        throw new AppError('Community post is not available', 404);
      }
      const metadata = getMetadata(item);
      const reportedByUsers = Array.isArray(metadata.reportedByUsers)
        ? metadata.reportedByUsers.map(String)
        : [];
      if (!reportedByUsers.includes(user.userId)) reportedByUsers.push(user.userId);

      const data = await communityService.update(id, {
        metadata: {
          ...metadata,
          isFlagged: true,
          flagReason: reason,
          reportedBy: user.userId,
          reportedByUsers,
          reportedAt: new Date().toISOString(),
        },
      });
      sendSuccess(res, data, 'Report submitted for moderation');
    } catch (error) {
      next(error);
    }
  }

  /** Owner edits content only; engagement and moderation fields stay server-owned. */
  private async applyUpdate(
    req: Request,
    res: Response,
    next: NextFunction,
    isModeration: boolean
  ): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const existing = await communityService.findById(id);

      if (!isModeration && user.role !== 'admin') {
        const isOwner = Boolean(existing.userId && existing.userId.toString() === user.userId);
        if (!isOwner) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const existingMetadata = getMetadata(existing);
      const mergedMetadata: Record<string, any> = isModeration ? { ...existingMetadata } : {};
      const cleanedBody: Record<string, any> = {};

      for (const [key, value] of Object.entries(req.body || {})) {
        if (key.startsWith('metadata.')) {
          const subKey = key.slice('metadata.'.length);
          if (!subKey) continue;
          if (!isModeration && ENGAGEMENT_KEYS.includes(subKey)) continue;
          mergedMetadata[subKey] = value;
        } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
          for (const [metaKey, metaValue] of Object.entries(value)) {
            if (!isModeration && ENGAGEMENT_KEYS.includes(metaKey)) continue;
            mergedMetadata[metaKey] = metaValue;
          }
        } else if (key === 'userId' || key === 'trainerId' || key === 'adminId') {
          // Ownership is never client-controlled.
          continue;
        } else if (key === 'status' && !isModeration && user.role !== 'admin') {
          // Moderation status cannot be overridden by post authors.
          continue;
        } else {
          cleanedBody[key] = value;
        }
      }

      const payload: Record<string, any> = { ...cleanedBody };
      if (isModeration) {
        payload.metadata = { ...existingMetadata, ...mergedMetadata };
      } else if (Object.keys(mergedMetadata).length > 0) {
        payload.metadata = { ...existingMetadata, ...mergedMetadata };
      }
      const data = await communityService.update(id, payload);
      sendSuccess(res, data, 'Community updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    await this.applyUpdate(req, res, next, false);
  }

  /** Admin-only moderation entry point; authorization is enforced by the route. */
  async moderate(req: Request, res: Response, next: NextFunction): Promise<void> {
    await this.applyUpdate(req, res, next, true);
  }

  /** Admin-only purge entry point; authorization is enforced by the route. */
  async removeModerated(req: Request, res: Response, next: NextFunction): Promise<void> {
    await this.remove(req, res, next);
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;

      if (user.role !== 'admin') {
        const item = await communityService.findById(id);
        if (!item.userId || item.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await communityService.remove(id);
      sendSuccess(res, data, 'Community deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const communityController = new CommunityController();

import { Request, Response, NextFunction } from 'express';
import { challengesService } from '../services/challenges.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { AppError } from '../../../shared/errors/AppError';
import { ensureAuthenticated } from '../../../utils/scoping';
import { UsersModel } from '../../users/models/users.model';

interface ChallengeParticipant {
  userId: string;
  name: string;
  role: string;
  joinedAt: string;
  progress: number;
  points: number;
  workouts: number;
}

/** Participation and ranking are server-owned; generic content edits cannot write them. */
const SERVER_OWNED_METADATA_KEYS = new Set([
  'participants',
  'participantsCount',
  'progress',
  'points',
  'workouts',
  'leaderboard',
  'rank',
]);
const OWNERSHIP_KEYS = new Set(['userId', 'trainerId', 'adminId']);

function getMetadata(item: any): Record<string, any> {
  return item?.metadata && typeof item.metadata === 'object' ? item.metadata : {};
}

function getParticipants(item: any): ChallengeParticipant[] {
  const participants = getMetadata(item).participants;
  return Array.isArray(participants) ? participants : [];
}

function getNumericTarget(item: any): number {
  const metadata = getMetadata(item);
  if (typeof metadata.targetValue === 'number' && metadata.targetValue > 0) return metadata.targetValue;
  const title = String(item.name || item.title || '').toLowerCase();
  const match = title.replace(/,/g, '').match(/(\d+)\s*(?:steps|liters|litres|km|kilometers|pushups|workouts)/);
  return match ? Number(match[1]) : 30;
}

function getRewardPoints(item: any): number {
  const value = Number(getMetadata(item).rewardPoints);
  return Number.isFinite(value) && value > 0 ? value : 500;
}

function normalizeCount(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

/**
 * Strips client-supplied ownership and server-owned participation fields while
 * preserving the stored metadata that generic content edits must not discard.
 */
function sanitizeChallengeBody(
  rawBody: Record<string, any> = {},
  existingMetadata: Record<string, any> = {}
): Record<string, any> {
  const cleaned: Record<string, any> = {};
  const metadata: Record<string, any> = { ...existingMetadata };

  for (const [key, value] of Object.entries(rawBody || {})) {
    if (key.startsWith('metadata.')) {
      const subKey = key.slice('metadata.'.length);
      if (!subKey || SERVER_OWNED_METADATA_KEYS.has(subKey)) continue;
      metadata[subKey] = value;
    } else if (key === 'metadata' && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [metaKey, metaValue] of Object.entries(value)) {
        if (SERVER_OWNED_METADATA_KEYS.has(metaKey)) continue;
        metadata[metaKey] = metaValue;
      }
    } else if (OWNERSHIP_KEYS.has(key)) {
      // Ownership is assigned from the authenticated identity, never from the request body.
      continue;
    } else {
      cleaned[key] = value;
    }
  }

  if (Object.keys(metadata).length > 0) cleaned.metadata = metadata;
  return cleaned;
}

function syncParticipantsCount(item: any): void {
  const metadata = getMetadata(item);
  if (Array.isArray(metadata.participants)) {
    metadata.participantsCount = metadata.participants.length;
  }
}

async function resolveDisplayName(userId: string, fallbackEmail: string): Promise<string> {
  try {
    const user = await UsersModel.findById(userId).select('name email').lean();
    return String((user as any)?.name || (user as any)?.email || fallbackEmail).split('@')[0];
  } catch {
    return fallbackEmail.split('@')[0];
  }
}

export class ChallengesController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};

      // Public directory allows all users to browse catalog
      if (req.query.userId) query.userId = req.query.userId;
      if (req.query.category && req.query.category !== 'all') query['metadata.category'] = req.query.category;
      if (req.query.difficulty && req.query.difficulty !== 'all') query['metadata.difficulty'] = req.query.difficulty;
      if (req.query.muscleGroup) query['metadata.muscleGroup'] = req.query.muscleGroup;

      if (!req.user || req.user.role !== 'admin') {
        query.status = { $nin: ['hidden', 'deleted', 'draft'] };
      } else if (req.query.status && req.query.status !== 'all') {
        query.status = req.query.status;
      }
      if (req.query.search) {
        query.$or = [
          { name: { $regex: String(req.query.search), $options: 'i' } },
          { title: { $regex: String(req.query.search), $options: 'i' } },
          { description: { $regex: String(req.query.search), $options: 'i' } },
        ];
      }

      const data = await challengesService.findAll(query, { skip, limit });
      data.forEach(syncParticipantsCount);
      const sanitized = !req.user
        ? data.map((item: any) => {
            const obj = item?.toObject ? item.toObject() : { ...item };
            if (obj.metadata && typeof obj.metadata === 'object') {
              obj.metadata = { ...obj.metadata };
              delete obj.metadata.participants;
            }
            return obj;
          })
        : data;
      sendSuccess(res, sanitized, 'Challenges records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await challengesService.findById(id);
      if (
        (!req.user || req.user.role !== 'admin') &&
        ['hidden', 'deleted', 'draft'].includes(String(data.status || '').toLowerCase())
      ) {
        throw new AppError('Challenge is not available', 404);
      }
      syncParticipantsCount(data);
      const result = !req.user
        ? (() => {
            const obj = (data as any)?.toObject ? (data as any).toObject() : { ...data };
            if (obj.metadata && typeof obj.metadata === 'object') {
              obj.metadata = { ...obj.metadata };
              delete obj.metadata.participants;
            }
            return obj;
          })()
        : data;
      sendSuccess(res, result, 'Challenges retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const body = sanitizeChallengeBody(req.body || {}, {});
      if (user.role !== 'admin') {
        body.userId = user.userId;
      } else if (typeof req.body?.userId === 'string') {
        body.userId = req.body.userId;
      }
      const data = await challengesService.create(body);
      sendSuccess(res, data, 'Challenges created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /** Owner/admin content edits only; participation always goes through /join or /progress. */
  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await challengesService.findById(id);

      if (user.role !== 'admin') {
        const isOwner = Boolean(item.userId && item.userId.toString() === user.userId);
        if (!isOwner) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const clean = sanitizeChallengeBody(
        req.body || {},
        (item.metadata as Record<string, any>) || {}
      );
      const data = await challengesService.update(id, clean);
      syncParticipantsCount(data);
      sendSuccess(res, data, 'Challenges updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /** Ranking is recomputed from stored progress so forged points cannot win. */
  async getLeaderboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const query: Record<string, any> =
        user.role === 'admin'
          ? { status: { $ne: 'deleted' } }
          : { status: { $nin: ['hidden', 'deleted', 'draft'] } };
      const challenges = await challengesService.findAll(query, { skip: 0, limit: 500 });
      const entries = challenges.flatMap((challenge: any) => {
        const metadata = getMetadata(challenge);
        const target = getNumericTarget(challenge);
        const rewardPoints = getRewardPoints(challenge);
        const challengeId = String(challenge._id);
        const challengeTitle = String(challenge.name || challenge.title || '');

        return getParticipants(challenge).map((participant) => {
          const progress = Math.max(0, Math.min(target, Number(participant.progress) || 0));
          const points = Math.max(0, Math.min(rewardPoints, Math.floor((progress / target) * rewardPoints)));
          return {
            ...participant,
            progress,
            points,
            workouts: normalizeCount(participant.workouts),
            challengeId,
            challengeTitle,
            targetValue: target,
            targetUnit: metadata.targetUnit || 'workouts',
          };
        });
      });

      entries.sort(
        (a, b) =>
          b.points - a.points ||
          b.progress - a.progress ||
          b.workouts - a.workouts ||
          String(a.joinedAt || '').localeCompare(String(b.joinedAt || '')) ||
          String(a.userId || '').localeCompare(String(b.userId || ''))
      );
      sendSuccess(
        res,
        entries.map((entry, index) => ({ ...entry, rank: index + 1 })),
        'Challenge leaderboard retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await challengesService.findById(id);
      if (['inactive', 'completed', 'archived', 'hidden', 'deleted', 'draft'].includes(String(item.status || '').toLowerCase())) {
        throw new AppError('This challenge is not open for participation', 409);
      }
      const metadata = getMetadata(item);
      const participants = getParticipants(item);
      const existingIndex = participants.findIndex((p) => String(p.userId) === user.userId);
      const shouldJoin = req.body?.joined !== false;

      if (shouldJoin && existingIndex === -1) {
        participants.push({
          userId: user.userId,
          name: await resolveDisplayName(user.userId, user.email),
          role: user.role,
          joinedAt: new Date().toISOString(),
          progress: 0,
          points: 0,
          workouts: 0,
        });
      } else if (!shouldJoin && existingIndex >= 0) {
        participants.splice(existingIndex, 1);
      }

      const data = await challengesService.update(id, {
        metadata: { ...metadata, participants, participantsCount: participants.length },
      });
      sendSuccess(res, data, shouldJoin ? 'Joined challenge successfully' : 'Left challenge successfully');
    } catch (error) {
      next(error);
    }
  }

  async logProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const amount = Number(req.body?.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new AppError('Progress amount must be a positive number', 400);
      }
      const item = await challengesService.findById(id);
      if (['inactive', 'completed', 'archived', 'hidden', 'deleted', 'draft'].includes(String(item.status || '').toLowerCase())) {
        throw new AppError('This challenge is closed for progress logging', 409);
      }
      const metadata = getMetadata(item);
      const participants = getParticipants(item);
      const index = participants.findIndex((p) => String(p.userId) === user.userId);
      if (index === -1) {
        throw new AppError('Join this challenge before logging progress', 403);
      }
      const target = getNumericTarget(item);
      const rewardPoints = getRewardPoints(item);
      const participant = participants[index];
      const progress = Math.max(0, Math.min(target, (Number(participant.progress) || 0) + amount));
      const points = Math.min(rewardPoints, Math.floor((progress / target) * rewardPoints));
      participants[index] = {
        ...participant,
        progress,
        points,
        workouts: normalizeCount(participant.workouts) + 1,
      };
      const data = await challengesService.update(id, {
        metadata: { ...metadata, participants, participantsCount: participants.length },
      });
      sendSuccess(res, { challenge: data, participant: participants[index] }, 'Challenge progress logged successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const id = req.params.id as string;
      const item = await challengesService.findById(id);

      if (user.role !== 'admin') {
        if (!item.userId || item.userId.toString() !== user.userId) {
          throw new AppError('Forbidden: You do not own this record', 403);
        }
      }

      const data = await challengesService.remove(id);
      sendSuccess(res, data, 'Challenges deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const challengesController = new ChallengesController();

import { Request, Response, NextFunction } from 'express';
import { searchService } from '../services/search.service';
import { ExercisesModel } from '../../exercises/models/exercises.model';
import { FoodModel } from '../../food/models/food.model';
import { UsersModel } from '../../users/models/users.model';
import { ChallengesModel } from '../../challenges/models/challenges.model';
import { CommunityModel } from '../../community/models/community.model';
import { SearchModel } from '../models/search.model';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { applyScopedListFilter, assertScopedItemAccess, ensureAuthenticated, stripProtectedScopedFields } from '../../../utils/scoping';

export class SearchController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = ensureAuthenticated(req);
      const q = String(req.query.q || req.query.search || '').trim();
      const category = String(req.query.type || req.query.category || 'all').toLowerCase();

      if (q) {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const results: any[] = [];

        if (category === 'all' || category === 'exercises') {
          const exerciseFilter: Record<string, any> = {
            $or: [{ name: regex }, { title: regex }, { description: regex }, { 'metadata.muscleGroup': regex }],
          };
          if (user.role !== 'admin') {
            exerciseFilter.$and = [
              {
                $or: [
                  { userId: user.userId },
                  { userId: { $exists: false } },
                  { userId: null },
                  { 'metadata.isSharedExercise': true },
                ],
              },
            ];
          }
          const exercises = await ExercisesModel.find(exerciseFilter).limit(10).lean();
          results.push(...exercises.map((e) => ({ ...e, resultType: 'exercise' })));
        }

        if (category === 'all' || category === 'food') {
          const foodFilter: Record<string, any> = {
            $or: [{ name: regex }, { title: regex }, { description: regex }, { 'metadata.category': regex }],
          };
          if (user.role !== 'admin') {
            foodFilter.$and = [
              {
                $or: [
                  { userId: user.userId },
                  { userId: { $exists: false } },
                  { userId: null },
                  { 'metadata.isSharedFood': true },
                ],
              },
            ];
          }
          const foods = await FoodModel.find(foodFilter).limit(10).lean();
          results.push(...foods.map((f) => ({ ...f, resultType: 'food' })));
        }

        if ((category === 'all' || category === 'users') && (user.role === 'admin' || user.role === 'trainer')) {
          const userFilter: Record<string, any> = {
            role: 'user',
            $or: [{ fullName: regex }, { name: regex }, { email: regex }],
          };
          if (user.role === 'trainer') {
            userFilter.trainerId = user.userId;
          }
          const users = await UsersModel.find(userFilter)
            .select('-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil')
            .limit(10)
            .lean();
          results.push(...users.map((u) => ({ ...u, resultType: 'user' })));
        }

        if (category === 'all' || category === 'trainers') {
          const trainerFilter: Record<string, any> = {
            role: 'trainer',
            ...(user.role !== 'admin' ? { trainerStatus: 'approved', status: 'active' } : {}),
            $or: [{ fullName: regex }, { name: regex }, { title: regex }, { 'metadata.specialties': regex }],
          };
          const trainers = await UsersModel.find(trainerFilter)
            .select('-password -verificationToken -verificationTokenExpires -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil')
            .limit(10)
            .lean();
          results.push(...trainers.map((t) => ({ ...t, resultType: 'trainer' })));
        }

        if (category === 'all' || category === 'challenges') {
          const challengesFilter: Record<string, any> = {
            ...(user.role !== 'admin' ? { status: { $nin: ['hidden', 'deleted', 'draft'] } } : {}),
            $or: [{ name: regex }, { title: regex }, { description: regex }],
          };
          const challenges = await ChallengesModel.find(challengesFilter).limit(10).lean();
          results.push(...challenges.map((c) => ({ ...c, resultType: 'challenge' })));
        }

        if (category === 'all' || category === 'community') {
          const communityFilter: Record<string, any> = {
            ...(user.role !== 'admin' ? { status: { $nin: ['hidden', 'deleted'] } } : {}),
            $or: [{ name: regex }, { title: regex }, { description: regex }],
          };
          const posts = await CommunityModel.find(communityFilter).limit(10).lean();
          results.push(...posts.map((p) => ({ ...p, resultType: 'community' })));
        }

        sendSuccess(res, results, 'Search results retrieved successfully');
        return;
      }

      const { skip, limit } = getPaginationOptions(req.query);
      const query: Record<string, any> = {};
      await applyScopedListFilter(req, query);
      const data = await searchService.findAll(query, { skip, limit });
      sendSuccess(res, data, 'Search records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /** Aggregated popular terms only — no individual search histories or PII are exposed. */
  async getPopular(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      ensureAuthenticated(req);
      const parsed = Number(req.query.limit);
      const limit = Number.isFinite(parsed) && parsed > 0 ? Math.min(20, Math.floor(parsed)) : 5;
      const popular = await SearchModel.aggregate([
        { $match: { 'metadata.query': { $exists: true, $ne: '' } } },
        {
          $group: {
            _id: { $toLower: { $trim: { input: '$metadata.query' } } },
            count: { $sum: 1 },
            lastSearched: { $max: '$createdAt' },
          },
        },
        { $match: { _id: { $ne: '' } } },
        { $sort: { count: -1, lastSearched: -1 } },
        { $limit: limit },
        { $project: { _id: 0, query: '$_id', count: 1 } },
      ]);
      sendSuccess(res, popular, 'Popular searches retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await searchService.findById(id);
      await assertScopedItemAccess(req, data);
      sendSuccess(res, data, 'Search retrieved successfully');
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
      const data = await searchService.create(body);
      sendSuccess(res, data, 'Search created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await searchService.findById(id);
      await assertScopedItemAccess(req, item);
      const data = await searchService.update(id, stripProtectedScopedFields(req, req.body));
      sendSuccess(res, data, 'Search updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const item = await searchService.findById(id);
      await assertScopedItemAccess(req, item);
      const data = await searchService.remove(id);
      sendSuccess(res, data, 'Search deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const searchController = new SearchController();


import { Router } from 'express';
import { searchController } from '../controllers/search.controller';
import { validate } from '../../../middlewares/validate.middleware';
import { authenticate } from '../../../middlewares/auth.middleware';
import { createSearchSchema, updateSearchSchema } from '../validators/search.validation';

export const searchRouter = Router();

searchRouter.use(authenticate);

searchRouter.get('/', (req, res, next) => searchController.getAll(req, res, next));
searchRouter.get('/popular', (req, res, next) => searchController.getPopular(req, res, next));
searchRouter.get('/:id', (req, res, next) => searchController.getById(req, res, next));
searchRouter.post('/', validate(createSearchSchema), (req, res, next) => searchController.create(req, res, next));
searchRouter.patch('/:id', validate(updateSearchSchema), (req, res, next) => searchController.update(req, res, next));
searchRouter.delete('/:id', (req, res, next) => searchController.remove(req, res, next));

export default searchRouter;

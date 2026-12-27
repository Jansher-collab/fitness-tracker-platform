import { Router } from 'express';
import { authenticate } from '../../../middlewares/auth.middleware';
import { upload, privateImageUpload } from '../../../middlewares/upload.middleware';
import { uploadsController } from '../controllers/uploads.controller';

export const uploadsRouter = Router();

uploadsRouter.use(authenticate);

uploadsRouter.post('/private-image', privateImageUpload.single('image'), (req, res, next) =>
  uploadsController.uploadPrivateImage(req, res, next)
);
uploadsRouter.get('/image/:filename', (req, res, next) =>
  uploadsController.getPrivateImage(req, res, next)
);
uploadsRouter.post('/post-image', upload.single('image'), (req, res, next) =>
  uploadsController.uploadPostImage(req, res, next)
);

export default uploadsRouter;

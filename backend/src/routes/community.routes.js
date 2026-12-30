import { Router } from 'express';
import * as communityController from '../controllers/community.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { writeRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/posts', communityController.getPosts);
router.post('/posts', writeRateLimiter, communityController.createPost);
router.get('/posts/:id', communityController.getPostById);
router.post('/posts/:id/comments', writeRateLimiter, communityController.addComment);
router.post('/posts/:id/like', communityController.togglePostLike);
router.post('/posts/:id/accept', communityController.acceptAnswer);
router.post('/posts/:id/report', communityController.reportPost);

export default router;

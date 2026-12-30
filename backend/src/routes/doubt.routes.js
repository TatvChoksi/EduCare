import { Router } from 'express';
import * as doubtController from '../controllers/doubt.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { aiRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/ai/status', doubtController.getStatus);
router.post('/ai/ask', aiRateLimiter, doubtController.askStandaloneAI);
router.post('/doubts', aiRateLimiter, doubtController.createDoubt);
router.get('/doubts/my-doubts', doubtController.getMyDoubts);
router.get('/doubts/:id', doubtController.getDoubtById);
router.post('/doubts/:id/reply', aiRateLimiter, doubtController.replyOrFollowUpDoubt);
router.post('/doubts/:id/regenerate', aiRateLimiter, doubtController.regenerateAIAnswer);
router.post('/doubts/:id/request-tutor', doubtController.requestTutorAssistance);

export default router;

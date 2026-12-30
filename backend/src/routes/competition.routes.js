import { Router } from 'express';
import * as competitionController from '../controllers/competition.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.post('/match', competitionController.createCompetitionMatch);
router.post('/:id/submit', competitionController.submitCompetition);
router.get('/leaderboard', competitionController.getLeaderboard);

export default router;

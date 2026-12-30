import { Router } from 'express';
import * as examController from '../controllers/exam.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', examController.getExams);
router.get('/history', examController.getExamHistory);
router.post('/custom', examController.createCustomExam);
router.get('/:id', examController.getExamById);
router.post('/:id/start', examController.startExam);
router.post('/:id/proctor-event', examController.logProctoringEvent);
router.post('/:id/submit', examController.submitExam);
router.get('/:id/result', examController.getExamResult);

export default router;

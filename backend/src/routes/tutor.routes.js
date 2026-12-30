import { Router } from 'express';
import * as tutorController from '../controllers/tutor.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireAssignedTutorOrAdmin, requireRole } from '../middlewares/rbac.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/sessions', tutorController.getTutorSessions);

router.use(requireRole('tutor', 'admin'));
router.get('/dashboard', tutorController.getTutorDashboard);
router.get('/students', tutorController.getAssignedStudents);
router.get('/students/:studentId', requireAssignedTutorOrAdmin, tutorController.getAssignedStudentDetail);
router.get('/doubts', tutorController.getTutorDoubts);
router.post('/doubts/:id/reply', tutorController.replyToDoubt);
router.post('/sessions', tutorController.createSession);
router.put('/sessions/:id', tutorController.updateSession);
router.delete('/sessions/:id', tutorController.deleteSession);

export default router;

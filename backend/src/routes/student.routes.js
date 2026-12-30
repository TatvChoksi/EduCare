import { Router } from 'express';
import * as studentController from '../controllers/student.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.get('/profile', studentController.getStudentProfile);
router.put('/profile', studentController.updateStudentProfile);
router.get('/dashboard', studentController.getStudentDashboard);
router.get('/progress', studentController.getStudentProgress);
router.get('/assigned-tutor', studentController.getAssignedTutor);
router.get('/study-history', studentController.getStudyHistory);
router.get('/goals', studentController.getGoals);
router.post('/goals', studentController.createGoal);
router.put('/goals/:id', studentController.updateGoal);
router.delete('/goals/:id', studentController.deleteGoal);

export default router;

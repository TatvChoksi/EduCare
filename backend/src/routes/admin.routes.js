import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', adminController.getAdminDashboard);
router.get('/users', adminController.getUsers);
router.patch('/users/:userId/toggle-status', adminController.toggleUserStatus);
router.post('/tutors', adminController.createTutor);
router.post('/assign-tutor', adminController.assignTutorToStudent);
router.post('/standards', adminController.createStandard);
router.post('/subjects', adminController.createSubject);
router.post('/chapters', adminController.createChapter);
router.post('/lectures', adminController.createLecture);
router.post('/resources', adminController.createResource);
router.post('/questions', adminController.createQuestion);
router.post('/questions/import-csv', adminController.importQuestionsCSV);
router.get('/reports', adminController.getReports);
router.put('/reports/:id', adminController.resolveReport);

export default router;

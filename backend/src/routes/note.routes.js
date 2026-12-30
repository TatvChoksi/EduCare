import { Router } from 'express';
import * as noteController from '../controllers/note.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.post('/', noteController.createNote);
router.get('/', noteController.getMyNotes);
router.put('/:id', noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

export default router;

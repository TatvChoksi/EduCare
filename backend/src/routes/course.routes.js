import { Router } from 'express';
import * as courseController from '../controllers/course.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { writeRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();

router.get('/standards', courseController.getStandards);
router.get('/subjects/:standardId', requireAuth, courseController.getSubjectsByStandard);
router.get('/chapters/:subjectId', requireAuth, courseController.getChaptersBySubject);
router.get('/lectures/:chapterId', requireAuth, courseController.getLecturesByChapter);
router.get('/lectures/detail/:lectureId', requireAuth, courseController.getLectureDetail);
router.post('/lectures/:lectureId/progress', requireAuth, courseController.updateLectureProgress);
router.get('/lectures/:lectureId/comments', requireAuth, courseController.getLectureComments);
router.post('/lectures/:lectureId/comments', requireAuth, writeRateLimiter, courseController.addLectureComment);
router.post('/lectures/comments/:commentId/like', requireAuth, courseController.toggleCommentLike);
router.delete('/lectures/comments/:commentId', requireAuth, courseController.deleteLectureComment);

export default router;

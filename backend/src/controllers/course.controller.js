import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  Chapter,
  Enrollment,
  LearningResource,
  Lecture,
  Standard,
  StudentProfile,
  StudyActivity,
  Subject,
  VideoComment
} from '../models/index.js';

export const getStandards = asyncHandler(async (_req, res) => {
  const standards = await Standard.find({ isActive: true }).sort({ level: 1 }).lean();
  res.status(200).json({ success: true, data: standards });
});

export const getSubjectsByStandard = asyncHandler(async (req, res) => {
  const { standardId } = req.params;

  if (req.user?.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    if (profile && String(profile.standardId) !== String(standardId)) {
      throw new AppError('You can only access subjects for your enrolled standard', 403);
    }
  }

  const subjects = await Subject.find({ standardId, isPublished: true }).lean();

  let enrollment = null;
  if (req.user?.role === 'student') {
    enrollment = await Enrollment.findOne({ studentId: req.user._id, standardId }).lean();
  }

  const enriched = await Promise.all(
    subjects.map(async (subj) => {
      const chapters = await Chapter.find({ subjectId: subj._id, isPublished: true }).select('_id').lean();
      const chapterIds = chapters.map((c) => c._id);
      const lectures = await Lecture.find({ chapterId: { $in: chapterIds }, isPublished: true }).select('_id').lean();
      const totalLectures = lectures.length;
      const completedSet = new Set((enrollment?.completedLectures || []).map(String));
      const completedCount = lectures.filter((l) => completedSet.has(String(l._id))).length;
      const completionPercentage = totalLectures > 0 ? Math.round((completedCount / totalLectures) * 100) : 0;

      return {
        ...subj,
        totalChapters: chapters.length,
        totalLectures,
        completedLectures: completedCount,
        completionPercentage
      };
    })
  );

  res.status(200).json({ success: true, data: enriched });
});

export const getChaptersBySubject = asyncHandler(async (req, res) => {
  const { subjectId } = req.params;
  const subject = await Subject.findById(subjectId).lean();
  if (!subject) throw new AppError('Subject not found', 404);

  if (req.user?.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    if (profile && String(profile.standardId) !== String(subject.standardId)) {
      throw new AppError('You can only access content for your enrolled standard', 403);
    }
  }

  const chapters = await Chapter.find({ subjectId, isPublished: true }).sort({ order: 1, chapterNumber: 1 }).lean();
  const enrollment = req.user?.role === 'student'
    ? await Enrollment.findOne({ studentId: req.user._id, standardId: subject.standardId }).lean()
    : null;
  const completedSet = new Set((enrollment?.completedLectures || []).map(String));

  const enriched = await Promise.all(
    chapters.map(async (ch) => {
      const lectures = await Lecture.find({ chapterId: ch._id, isPublished: true }).sort({ order: 1 }).lean();
      const resources = await LearningResource.find({ chapterId: ch._id, isPublished: true }).lean();
      const completedCount = lectures.filter((l) => completedSet.has(String(l._id))).length;
      return {
        ...ch,
        lectures,
        resources,
        totalLectures: lectures.length,
        completedLectures: completedCount,
        isCompleted: lectures.length > 0 && completedCount === lectures.length
      };
    })
  );

  res.status(200).json({ success: true, data: { subject, chapters: enriched } });
});

export const getLecturesByChapter = asyncHandler(async (req, res) => {
  const { chapterId } = req.params;
  const lectures = await Lecture.find({ chapterId, isPublished: true }).sort({ order: 1 }).lean();
  res.status(200).json({ success: true, data: lectures });
});

export const getLectureDetail = asyncHandler(async (req, res) => {
  const { lectureId } = req.params;
  const lecture = await Lecture.findById(lectureId).lean();
  if (!lecture) throw new AppError('Lecture not found', 404);

  const chapter = await Chapter.findById(lecture.chapterId).lean();
  const subject = chapter ? await Subject.findById(chapter.subjectId).lean() : null;

  if (req.user?.role === 'student' && subject) {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    if (profile && String(profile.standardId) !== String(subject.standardId)) {
      throw new AppError('Forbidden for your enrolled standard', 403);
    }
  }

  const siblingLectures = await Lecture.find({ chapterId: lecture.chapterId, isPublished: true })
    .sort({ order: 1 })
    .select('_id title duration order')
    .lean();

  const idx = siblingLectures.findIndex((l) => String(l._id) === String(lecture._id));
  const prevLecture = idx > 0 ? siblingLectures[idx - 1] : null;
  const nextLecture = idx >= 0 && idx < siblingLectures.length - 1 ? siblingLectures[idx + 1] : null;

  const resources = await LearningResource.find({ chapterId: lecture.chapterId, isPublished: true }).lean();

  let progress = { watchedSeconds: 0, completed: false, isFavorite: false };
  if (req.user?.role === 'student' && subject) {
    const enrollment = await Enrollment.findOne({ studentId: req.user._id, standardId: subject.standardId }).lean();
    const lp = enrollment?.lectureProgress?.find((p) => String(p.lectureId) === String(lecture._id));
    if (lp) {
      progress.watchedSeconds = lp.watchedSeconds;
      progress.completed = lp.completed;
    }
    progress.isFavorite = (enrollment?.favoriteLectures || []).some((id) => String(id) === String(lecture._id));
  }

  res.status(200).json({
    success: true,
    data: { lecture, chapter, subject, resources, progress, prevLecture, nextLecture, siblingLectures }
  });
});

export const updateLectureProgress = asyncHandler(async (req, res) => {
  const { lectureId } = req.params;
  const { watchedSeconds = 0, completed = false, minutesDelta = 0, toggleFavorite } = req.body;

  const lecture = await Lecture.findById(lectureId).lean();
  if (!lecture) throw new AppError('Lecture not found', 404);
  const chapter = await Chapter.findById(lecture.chapterId).lean();
  const subject = await Subject.findById(chapter.subjectId).lean();

  let enrollment = await Enrollment.findOne({ studentId: req.user._id, standardId: subject.standardId });
  if (!enrollment) {
    enrollment = await Enrollment.create({ studentId: req.user._id, standardId: subject.standardId });
  }

  if (typeof toggleFavorite === 'boolean') {
    const exists = enrollment.favoriteLectures.some((id) => String(id) === String(lectureId));
    if (toggleFavorite && !exists) enrollment.favoriteLectures.push(lecture._id);
    if (!toggleFavorite && exists) {
      enrollment.favoriteLectures = enrollment.favoriteLectures.filter((id) => String(id) !== String(lectureId));
    }
  } else {
    const idx = enrollment.lectureProgress.findIndex((p) => String(p.lectureId) === String(lectureId));
    if (idx >= 0) {
      enrollment.lectureProgress[idx].watchedSeconds = Math.max(watchedSeconds, enrollment.lectureProgress[idx].watchedSeconds);
      enrollment.lectureProgress[idx].completed = enrollment.lectureProgress[idx].completed || Boolean(completed);
      enrollment.lectureProgress[idx].lastWatchedAt = new Date();
    } else {
      enrollment.lectureProgress.push({
        lectureId: lecture._id,
        watchedSeconds,
        completed: Boolean(completed),
        lastWatchedAt: new Date()
      });
    }

    if (completed && !enrollment.completedLectures.some((id) => String(id) === String(lectureId))) {
      enrollment.completedLectures.push(lecture._id);
      await StudentProfile.updateOne(
        { userId: req.user._id },
        { $inc: { 'studyStats.completedLectures': 1, totalXP: 20 } }
      );
    }

    if (minutesDelta > 0) {
      const todayStr = new Date().toISOString().slice(0, 10);
      await StudyActivity.updateOne(
        { studentId: req.user._id, date: todayStr },
        { $inc: { minutesSpent: minutesDelta, lecturesWatched: completed ? 1 : 0 } },
        { upsert: true }
      );
      await StudentProfile.updateOne(
        { userId: req.user._id },
        { $inc: { 'studyStats.totalStudyMinutes': minutesDelta }, $set: { lastStudyDate: new Date() } }
      );
    }
  }

  await enrollment.save();
  res.status(200).json({ success: true, data: enrollment });
});

export const getLectureComments = asyncHandler(async (req, res) => {
  const { lectureId } = req.params;
  const comments = await VideoComment.find({ lectureId, status: 'active' })
    .populate('studentId', 'name role profileImage')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: comments });
});

export const addLectureComment = asyncHandler(async (req, res) => {
  const { lectureId } = req.params;
  const { content, timestamp = null, parentCommentId = null } = req.body;
  if (!content?.trim()) throw new AppError('Comment content is required', 400);

  const comment = await VideoComment.create({
    lectureId,
    studentId: req.user._id,
    content: content.trim(),
    timestamp,
    parentCommentId
  });

  const populated = await comment.populate('studentId', 'name role profileImage');
  res.status(201).json({ success: true, data: populated });
});

export const toggleCommentLike = asyncHandler(async (req, res) => {
  const comment = await VideoComment.findById(req.params.commentId);
  if (!comment) throw new AppError('Comment not found', 404);
  const uid = String(req.user._id);
  const hasLiked = comment.likes.some((id) => String(id) === uid);
  if (hasLiked) {
    comment.likes = comment.likes.filter((id) => String(id) !== uid);
  } else {
    comment.likes.push(req.user._id);
  }
  await comment.save();
  res.status(200).json({ success: true, data: comment });
});

export const deleteLectureComment = asyncHandler(async (req, res) => {
  const comment = await VideoComment.findById(req.params.commentId);
  if (!comment) throw new AppError('Comment not found', 404);
  if (String(comment.studentId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You can only delete your own comments', 403);
  }
  comment.status = 'deleted';
  await comment.save();
  res.status(200).json({ success: true, message: 'Comment deleted' });
});

import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { PrivateNote } from '../models/PrivateNote.js';

export const createNote = asyncHandler(async (req, res) => {
  const { title, content, standardId, subjectId, chapterId, lectureId, videoTimestamp, isBookmarked } = req.body;
  if (!title?.trim()) throw new AppError('Note title is required', 400);

  const note = await PrivateNote.create({
    studentId: req.user._id,
    title: title.trim(),
    content: content || '',
    standardId: standardId || null,
    subjectId: subjectId || null,
    chapterId: chapterId || null,
    lectureId: lectureId || null,
    videoTimestamp: videoTimestamp ?? null,
    isBookmarked: Boolean(isBookmarked)
  });

  res.status(201).json({ success: true, data: note });
});

export const getMyNotes = asyncHandler(async (req, res) => {
  const filter = { studentId: req.user._id };
  if (req.query.lectureId) filter.lectureId = req.query.lectureId;
  if (req.query.chapterId) filter.chapterId = req.query.chapterId;
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.bookmarked === 'true') filter.isBookmarked = true;
  if (req.query.search) {
    filter.$or = [
      { title: { $regex: req.query.search, $options: 'i' } },
      { content: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const notes = await PrivateNote.find(filter)
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .populate('lectureId', 'title')
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: notes });
});

export const updateNote = asyncHandler(async (req, res) => {
  const note = await PrivateNote.findOne({ _id: req.params.id, studentId: req.user._id });
  if (!note) throw new AppError('Private note not found', 404);

  const allowed = ['title', 'content', 'videoTimestamp', 'isBookmarked'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) note[key] = req.body[key];
  }
  await note.save();

  res.status(200).json({ success: true, data: note });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const deleted = await PrivateNote.findOneAndDelete({ _id: req.params.id, studentId: req.user._id });
  if (!deleted) throw new AppError('Private note not found', 404);
  res.status(200).json({ success: true, message: 'Note deleted' });
});

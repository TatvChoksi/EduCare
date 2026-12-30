import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { CommunityComment, CommunityPost, Report, Subject } from '../models/index.js';
import { generateEducationalAnswer } from '../services/ai.service.js';
import { createNotification } from '../services/notification.service.js';

export const getPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { status: 'active' };
  if (req.query.standardId) filter.standardId = req.query.standardId;
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.search) {
    filter.$or = [
      { title: { $regex: req.query.search, $options: 'i' } },
      { content: { $regex: req.query.search, $options: 'i' } },
      { tags: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const sort = req.query.sort === 'popular' ? { likes: -1, createdAt: -1 } : { createdAt: -1 };

  const [posts, total] = await Promise.all([
    CommunityPost.find(filter)
      .populate('authorId', 'name role profileImage')
      .populate('standardId', 'name')
      .populate('subjectId', 'name')
      .populate('chapterId', 'title')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    CommunityPost.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    data: posts,
    pagination: buildPaginationMeta({ page, limit, total })
  });
});

export const createPost = asyncHandler(async (req, res) => {
  const { standardId, subjectId, chapterId = null, title, content, tags = [], requestAI = false } = req.body;
  if (!standardId || !subjectId || !title?.trim() || !content?.trim()) {
    throw new AppError('Standard, subject, title, and content are required', 400);
  }

  const post = await CommunityPost.create({
    authorId: req.user._id,
    standardId,
    subjectId,
    chapterId,
    title: title.trim(),
    content: content.trim(),
    tags,
    aiRequested: Boolean(requestAI)
  });

  if (requestAI) {
    const subject = await Subject.findById(subjectId).lean();
    const aiReply = await generateEducationalAnswer({
      subjectName: subject?.name,
      question: `${title}\n${content}`
    });
    await CommunityComment.create({
      postId: post._id,
      isAI: true,
      content: aiReply.text
    });
  }

  const populated = await post.populate('authorId', 'name role profileImage');
  res.status(201).json({ success: true, data: populated });
});

export const getPostById = asyncHandler(async (req, res) => {
  const post = await CommunityPost.findOne({ _id: req.params.id, status: 'active' })
    .populate('authorId', 'name role profileImage')
    .populate('standardId', 'name')
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .lean();
  if (!post) throw new AppError('Post not found', 404);

  const comments = await CommunityComment.find({ postId: post._id, status: 'active' })
    .populate('authorId', 'name role profileImage')
    .sort({ createdAt: 1 })
    .lean();

  res.status(200).json({ success: true, data: { post, comments } });
});

export const addComment = asyncHandler(async (req, res) => {
  const { content, parentCommentId = null } = req.body;
  if (!content?.trim()) throw new AppError('Comment content is required', 400);

  const post = await CommunityPost.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);

  const comment = await CommunityComment.create({
    postId: post._id,
    authorId: req.user._id,
    content: content.trim(),
    parentCommentId
  });

  if (String(post.authorId) !== String(req.user._id)) {
    await createNotification(req.app, {
      recipientId: post.authorId,
      senderId: req.user._id,
      type: 'community_reply',
      title: 'New Community Reply',
      message: `${req.user.name} replied to "${post.title}"`,
      relatedEntityId: post._id
    });
  }

  const populated = await comment.populate('authorId', 'name role profileImage');
  res.status(201).json({ success: true, data: populated });
});

export const togglePostLike = asyncHandler(async (req, res) => {
  const post = await CommunityPost.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);
  const uid = String(req.user._id);
  const liked = post.likes.some((id) => String(id) === uid);
  if (liked) {
    post.likes = post.likes.filter((id) => String(id) !== uid);
  } else {
    post.likes.push(req.user._id);
  }
  await post.save();
  res.status(200).json({ success: true, data: { likesCount: post.likes.length, liked: !liked } });
});

export const acceptAnswer = asyncHandler(async (req, res) => {
  const post = await CommunityPost.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);
  if (String(post.authorId) !== String(req.user._id) && req.user.role !== 'tutor' && req.user.role !== 'admin') {
    throw new AppError('Forbidden', 403);
  }
  post.acceptedCommentId = req.body.commentId;
  await post.save();
  res.status(200).json({ success: true, data: post });
});

export const reportPost = asyncHandler(async (req, res) => {
  const report = await Report.create({
    reporterId: req.user._id,
    targetType: 'post',
    targetId: req.params.id,
    reason: req.body.reason || 'Inappropriate content'
  });
  res.status(201).json({ success: true, message: 'Report submitted for review', data: report });
});

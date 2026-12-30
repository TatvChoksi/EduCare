import mongoose from 'mongoose';

const lectureSchema = new mongoose.Schema(
  {
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Lecture title is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    videoUrl: {
      type: String,
      required: [true, 'Video URL is required']
    },
    duration: {
      type: Number, // seconds
      default: 0
    },
    order: {
      type: Number,
      default: 0
    },
    isPublished: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

lectureSchema.index({ chapterId: 1, order: 1 });

export const Lecture = mongoose.model('Lecture', lectureSchema);

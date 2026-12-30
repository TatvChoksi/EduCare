import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Chapter title is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    chapterNumber: {
      type: Number,
      required: true,
      min: 1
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

chapterSchema.index({ subjectId: 1, order: 1 });

export const Chapter = mongoose.model('Chapter', chapterSchema);

import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    standardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Standard',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    thumbnail: {
      type: String,
      default: ''
    },
    teacherName: {
      type: String,
      trim: true,
      default: ''
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

subjectSchema.index({ standardId: 1, isPublished: 1 });

export const Subject = mongoose.model('Subject', subjectSchema);

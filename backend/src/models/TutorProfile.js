import mongoose from 'mongoose';

const tutorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    qualification: {
      type: String,
      trim: true,
      default: ''
    },
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
      }
    ],
    assignedStandards: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Standard'
      }
    ],
    experience: {
      type: String,
      trim: true,
      default: ''
    },
    availability: {
      type: String,
      trim: true,
      default: ''
    },
    isApproved: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

export const TutorProfile = mongoose.model('TutorProfile', tutorProfileSchema);

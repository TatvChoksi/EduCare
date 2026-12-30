import mongoose from 'mongoose';

const tutorAssignmentSchema = new mongoose.Schema(
  {
    tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
    assignedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

tutorAssignmentSchema.index({ tutorId: 1, isActive: 1 });
tutorAssignmentSchema.index({ studentId: 1, isActive: 1 });

export const TutorAssignment = mongoose.model('TutorAssignment', tutorAssignmentSchema);

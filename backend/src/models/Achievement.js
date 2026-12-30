import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'award' },
    criteriaType: { type: String, required: true },
    threshold: { type: Number, required: true },
    xpReward: { type: Number, default: 50 }
  },
  { timestamps: true }
);

export const Achievement = mongoose.model('Achievement', achievementSchema);

import mongoose from 'mongoose';

const standardSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Standard name is required'],
      trim: true
    },
    level: {
      type: Number,
      required: [true, 'Standard level is required'],
      unique: true,
      min: 1,
      max: 12
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

export const Standard = mongoose.model('Standard', standardSchema);

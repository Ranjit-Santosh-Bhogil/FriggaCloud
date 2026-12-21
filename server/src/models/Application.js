import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Applied',
  'OA',
  'Interview',
  'Offer',
  'Rejected',
];

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company name is required.'],
      trim: true,
      maxlength: [120, 'Company name must be 120 characters or fewer.'],
    },
    role: {
      type: String,
      required: [true, 'Role title is required.'],
      trim: true,
      maxlength: [120, 'Role title must be 120 characters or fewer.'],
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
      },
      default: 'Applied',
    },
    platform: {
      type: String,
      trim: true,
      maxlength: [60, 'Platform must be 60 characters or fewer.'],
      default: 'Campus',
      set: (value) =>
        typeof value === 'string' && value.trim() === '' ? 'Campus' : value,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be 500 characters or fewer.'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Application = mongoose.model('Application', applicationSchema);

export default Application;

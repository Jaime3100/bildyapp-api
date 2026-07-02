import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, required: true },
    number: { type: String, trim: true, required: true },
    postal: { type: String, trim: true, required: true },
    city: { type: String, trim: true, required: true },
    province: { type: String, trim: true, required: true }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    projectCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    address: addressSchema,
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    notes: {
      type: String,
      trim: true
    },
    active: {
      type: Boolean,
      default: true,
      index: true
    },
    deleted: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

projectSchema.index({ company: 1, projectCode: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
projectSchema.index({ company: 1, deleted: 1, client: 1 });
projectSchema.index({ company: 1, deleted: 1, active: 1 });

export const Project = mongoose.model('Project', projectSchema);

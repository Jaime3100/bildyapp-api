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

const clientSchema = new mongoose.Schema(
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
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    cif: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    },
    address: addressSchema,
    deleted: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

clientSchema.index({ company: 1, cif: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
clientSchema.index({ company: 1, deleted: 1, name: 1 });

export const Client = mongoose.model('Client', clientSchema);

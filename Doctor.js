import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  specialization: { type: String, required: true },
  experienceYears: { type: Number, required: true },
  availableSlots: [{ type: String }], // e.g., ["09:00 AM", "10:30 AM", "02:00 PM"]
  consultationFee: { type: Number, required: true }
}, { timestamps: true });

export default mongoose.model('Doctor', doctorSchema);
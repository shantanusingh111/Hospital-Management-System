import mongoose from 'mongoose';
const WardBedSchema = new mongoose.Schema({
  bedNumber: { type: String, required: true, unique: true },
  wardType: { type: String, enum: ['General', 'ICU', 'Pediatric', 'Surgical'], required: true },
  isOccupied: { type: Boolean, default: false },
  assignedPatientEmail: { type: String, default: '' }
}, { timestamps: true });
export default mongoose.model('WardBed', WardBedSchema);
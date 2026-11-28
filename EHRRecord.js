import mongoose from 'mongoose';

const EHRRecordSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  patientName: { type: String, required: true },
  doctorName: { type: String, required: true },
  clinicalNotes: { type: String, required: true },
  prescription: { type: String, required: true },
  // Vitals tracking
  vitals: {
    bloodPressure: { type: String, default: '120/80' },
    pulseRate: { type: Number, default: 72 },
    temperature: { type: Number, default: 98.6 }
  }
}, { timestamps: true });

export default mongoose.model('EHRRecord', EHRRecordSchema);
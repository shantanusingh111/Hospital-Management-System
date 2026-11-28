import mongoose from 'mongoose';
const LabOrderSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  testName: { type: String, required: true },
  orderedBy: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending' },
  resultsData: { type: String, default: '' },
  reportUrl: { type: String, default: '' }
}, { timestamps: true });
export default mongoose.model('LabOrder', LabOrderSchema);
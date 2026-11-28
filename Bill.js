import mongoose from 'mongoose';

const BillSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  patientName: { type: String, required: true },
  consultationFee: { type: Number, required: true },
  medicinesFee: { type: Number, default: 0 },
  testsFee: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' }
}, { timestamps: true });

export default mongoose.model('Bill', BillSchema);
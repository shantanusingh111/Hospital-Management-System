import mongoose from 'mongoose';

const AppointmentSchema = new mongoose.Schema({
  patientEmail: { type: String, required: true },
  patientName: { type: String, required: true }, // Added tracking parameter
  doctorName: { type: String, required: true },
  specialty: { type: String, required: true },
  date: { type: String, required: true },
  slot: { type: String, required: true },
  symptoms: { type: String }
}, { timestamps: true });

export default mongoose.model('Appointment', AppointmentSchema);
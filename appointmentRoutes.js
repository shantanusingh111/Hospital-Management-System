import express from 'express';
import Appointment from '../models/Appointment.js';

const router = express.Router();

// 🚀 Get all appointments (Global Ledger)
router.get('/admin/global', async (req, res) => {
  try {
    const list = await Appointment.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🚀 Get specific patient appointments
router.get('/:email', async (req, res) => {
  try {
    const list = await Appointment.find({ patientEmail: req.params.email }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🚀 Create New Appointment with Patient Details
router.post('/', async (req, res) => {
  try {
    const { patientEmail, patientName, doctorName, specialty, date, slot, symptoms } = req.body;
    
    const newAppointment = await Appointment.create({
      patientEmail,
      patientName,
      doctorName,
      specialty,
      date,
      slot,
      symptoms
    });
    
    res.status(201).json({ success: true, appointment: newAppointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
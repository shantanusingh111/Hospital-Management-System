import express from 'express';
import EHRRecord from '../models/EHRRecord.js';

const router = express.Router();

// 🚀 1. POST /api/ehr/records -> Commit new clinical chart notes & prescription
router.post('/records', async (req, res) => {
  try {
    const { patientEmail, patientName, doctorName, clinicalNotes, prescription, vitals } = req.body;
    const newRecord = await EHRRecord.create({
      patientEmail,
      patientName,
      doctorName,
      clinicalNotes,
      prescription,
      vitals
    });
    res.status(201).json({ success: true, record: newRecord });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🚀 2. GET /api/ehr/records/patient/:email -> Fetch complete history timeline for a patient
router.get('/records/patient/:email', async (req, res) => {
  try {
    const history = await EHRRecord.find({ patientEmail: req.params.email }).sort({ createdAt: -1 });
    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🚀 3. POST /api/ehr/vitals -> Fast log patient vitals separately
router.post('/vitals', async (req, res) => {
  try {
    const { patientEmail, patientName, doctorName, vitals } = req.body;
    const newVitalLog = await EHRRecord.create({
      patientEmail,
      patientName,
      doctorName,
      clinicalNotes: "Routine Vitals Logged Entry",
      prescription: "N/A",
      vitals
    });
    res.status(201).json({ success: true, log: newVitalLog });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 🚀 4. GET /api/ehr/vitals/:email -> Fetch vital check logs history 
router.get('/vitals/:email', async (req, res) => {
  try {
    const logs = await EHRRecord.find({ patientEmail: req.params.email }, 'vitals createdAt').sort({ createdAt: -1 });
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
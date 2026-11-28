import express from 'express';
import Bill from '../models/Bill.js';
const router = express.Router();

// 1. POST /api/bills -> Generate a new invoice record row
router.post('/', async (req, res) => {
  try {
    const { patientEmail, patientName, consultationFee, medicinesFee, testsFee } = req.body;
    const totalAmount = Number(consultationFee) + Number(medicinesFee || 0) + Number(testsFee || 0);

    const newBill = await Bill.create({
      patientEmail, patientName, consultationFee, medicinesFee, testsFee, totalAmount
    });
    res.status(201).json({ success: true, bill: newBill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. GET /api/bills -> Global financial tracking for admin
router.get('/', async (req, res) => {
  try {
    const allBills = await Bill.find({}).sort({ createdAt: -1 });
    res.json(allBills);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. GET /api/bills/patient/:email -> Individual patient tracking ledger
router.get('/patient/:email', async (req, res) => {
  try {
    const patientBills = await Bill.find({ patientEmail: req.params.email }).sort({ createdAt: -1 });
    res.json(patientBills);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 4. PATCH /api/bills/:id/pay -> Process secure payment confirmation
router.patch('/:id/pay', async (req, res) => {
  try {
    const updatedBill = await Bill.findByIdAndUpdate(
      req.params.id,
      { paymentStatus: 'Paid' },
      { new: true }
    );
    res.json({ success: true, bill: updatedBill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
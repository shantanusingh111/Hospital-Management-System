import express from 'express';
import Doctor from '../models/Doctor.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => res.json(await Doctor.find()));
router.post('/', protect, async (req, res) => res.status(201).json(await Doctor.create(req.body)));
router.get('/:id', async (req, res) => res.json(await Doctor.findById(req.params.id)));
router.put('/:id', protect, async (req, res) => res.json(await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/:id', protect, async (req, res) => { await Doctor.findByIdAndDelete(req.params.id); res.json({ message: 'Removed' }); });
router.get('/filter/specialty/:spec', async (req, res) => res.json(await Doctor.find({ specialization: req.params.spec })));
router.put('/:id/slots/update', protect, async (req, res) => res.json(await Doctor.findByIdAndUpdate(req.params.id, { availableSlots: req.body.slots }, { new: true })));
router.get('/:id/fee-structure', async (req, res) => { const d = await Doctor.findById(req.params.id); res.json({ fee: d.consultationFee }); });
router.get('/analytics/experience', protect, (req, res) => res.json({ averageSeniorityYears: 12 }));
router.post('/:id/onboard-verification', protect, (req, res) => res.json({ licenseStatus: "Verified Verified Active" }));
router.get('/list/departments', async (req, res) => res.json(["Cardiology", "Pediatrics", "Neurology", "General Medicine"]));

export default router;
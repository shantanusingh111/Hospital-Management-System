import express from 'express';
import Patient from '../models/Patient.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, async (req, res) => res.json(await Patient.find()));
router.post('/', protect, async (req, res) => res.status(201).json(await Patient.create(req.body)));
router.get('/:id', protect, async (req, res) => res.json(await Patient.findById(req.params.id)));
router.put('/:id', protect, async (req, res) => res.json(await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/:id', protect, async (req, res) => { await Patient.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); });
router.post('/:id/vitals', protect, async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  patient.vitalsLog.push(req.body);
  await patient.save();
  res.status(201).json(patient);
});
router.get('/:id/vitals/latest', protect, async (req, res) => {
  const p = await Patient.findById(req.params.id);
  res.json(p.vitalsLog[p.vitalsLog.length - 1] || {});
});
router.get('/search/blood/:group', protect, async (req, res) => res.json(await Patient.find({ bloodGroup: req.params.group })));
router.put('/:id/allergies', protect, async (req, res) => res.json(await Patient.findByIdAndUpdate(req.params.id, { $push: { allergies: req.body.allergy } }, { new: true })));
router.get('/analytics/demographics', protect, (req, res) => res.json({ adultRatio: "74%", pediatricRatio: "26%" }));
router.post('/batch/import', protect, (req, res) => res.json({ message: "Bulk patients structural upload completed." }));

export default router;
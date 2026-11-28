import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import https from 'https';
import http from 'http';
import { Server } from 'socket.io';
import PDFDocument from 'pdfkit';
import nodemailer from 'nodemailer';
import Razorpay from 'razorpay';
import { GoogleGenAI } from '@google/genai';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import billRoutes from './routes/billRoutes.js';
import ehrRoutes from './routes/ehrRoutes.js';
import masterRemainingRoutes from './routes/masterRemainingRoutes.js';
import EHRRecord from './models/EHRRecord.js';

// Load .env from the exact same directory as server.js (backend/.env)
dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize External SDKs
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder'
});

// Database Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/hospital_management';
mongoose.connect(MONGO_URI)
  .then(() => console.log('🔗 MongoDB Cluster Connected'))
  .catch(err => console.error('🚫 MongoDB Connection Error:', err.message));

// Mount Core Routers
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/ehr', ehrRoutes);
app.use('/api', masterRemainingRoutes);

// Static Doctors List
const mockDoctors = [
  { _id: 'doc1', name: 'Dr. Rajesh Iyer', specialization: 'Orthopedics', consultationFee: 500 },
  { _id: 'doc2', name: 'Dr. Priya Patel', specialization: 'Pediatrics', consultationFee: 600 },
  { _id: 'doc3', name: 'Dr. Amit Singh', specialization: 'Neurology', consultationFee: 800 },
  { _id: 'doc4', name: 'Dr. Sunita Sharma', specialization: 'Cardiology', consultationFee: 750 }
];
app.get('/api/doctors', (req, res) => res.json(mockDoctors));

// 1. AI LLM Triage Analyzer (Gemini 3.5 Flash-Lite with 8s Timeout)
app.post('/api/hms/triage-analyzer', async (req, res) => {
  try {
    const { symptoms } = req.body;
    if (!symptoms?.trim()) return res.status(400).json({ message: 'Symptoms required' });

    console.log('🤖 Incoming Triage Request for:', symptoms);

    const prompt = `You are a clinical triage AI for a hospital in India. Analyze these patient symptoms and output strictly valid JSON:
    {
      "recommendedDepartment": "Department Name (e.g. Pulmonology, Cardiology, Orthopedics, Neurology, Pediatrics, General Medicine)",
      "urgencyLevel": "Routine | Elevated | Emergency",
      "primaryCareNotes": "1-2 sentence clinical advice and guidance for the patient"
    }
    Symptoms: "${symptoms}"`;

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Gemini API request timed out after 8s')), 8000)
    );

    const apiPromise = ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const response = await Promise.race([apiPromise, timeoutPromise]);
    console.log('✅ Gemini Triage Success:', response.text);
    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error('❌ Gemini Triage Error:', error.message);
    res.json({
      recommendedDepartment: 'General Medicine',
      urgencyLevel: 'Routine',
      primaryCareNotes: 'Baseline triage protocol applied. Proceed with outpatient booking.'
    });
  }
});

// 1B. Upgraded AI Medical Teleconsultation Chatbot (Gemini 3.5 Flash-Lite)
app.post('/api/hms/ai-chat', async (req, res) => {
  try {
    const { message, role } = req.body;
    if (!message?.trim()) return res.status(400).json({ reply: 'Please enter a message.' });

    const systemContext =
      role === 'doctor'
        ? 'You are PulseAI, a clinical decision-support assistant helping a hospital physician in India with differential diagnoses, drug dosages, and treatment guidelines. Keep answers concise, structured, and clinical (2-4 sentences).'
        : `You are PulseAI, the virtual medical assistant for PulseHMS Hospital in India.
- For life-threatening red-flag symptoms (such as chest pain, difficulty breathing, severe bleeding, or stroke signs), advise calling Indian emergency services (112 or 108) or visiting the PulseHMS Emergency Room immediately, and mention our Cardiology/Emergency team (Dr. Sunita Sharma).
- For non-emergency symptoms, provide brief, empathetic care guidance, recommend the exact matching specialist from our hospital roster (Dr. Rajesh Iyer - Orthopedics, Dr. Priya Patel - Pediatrics, Dr. Amit Singh - Neurology, Dr. Sunita Sharma - Cardiology), and guide the patient to book an appointment using the Roster Ledger tab.
- Never mention US numbers like 911. Keep responses clear, supportive, and 3-4 sentences long.`;

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI Chat timed out')), 8000)
    );

    const apiPromise = ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `${systemContext}\n\nUser (${role}): "${message}"`
    });

    const response = await Promise.race([apiPromise, timeoutPromise]);
    res.json({ success: true, reply: response.text });
  } catch (error) {
    console.error('❌ AI Chat Error:', error.message);
    res.json({
      success: true,
      reply: 'I am experiencing high network load. For urgent symptoms such as chest pain or shortness of breath, please call 112 / 108 or visit the PulseHMS Emergency Room immediately.'
    });
  }
});

// 2. Dynamic PDF Prescription Generator (PDFKit)
app.get('/api/ehr/records/:id/pdf', async (req, res) => {
  try {
    const record = await EHRRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Prescription_${record.patientName}.pdf`);
    doc.pipe(res);

    doc.fontSize(22).fillColor('#0891b2').text('PulseHMS Clinical Prescription', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#64748b').text(`Date: ${new Date(record.createdAt).toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(1.5);

    doc.fontSize(12).fillColor('#0f172a');
    doc.text(`Patient Name: ${record.patientName}`);
    doc.text(`Patient Email: ${record.patientEmail}`);
    doc.text(`Attending Physician: ${record.doctorName}`);
    doc.moveDown(1);

    if (record.vitals) {
      doc.fontSize(11).fillColor('#2563eb').text('Recorded Vitals:');
      doc.fillColor('#0f172a').text(
        `Blood Pressure: ${record.vitals.bloodPressure} mmHg  |  Pulse: ${record.vitals.pulseRate} bpm  |  Temp: ${record.vitals.temperature} °F`
      );
      doc.moveDown(1);
    }

    doc.fontSize(12).fillColor('#0891b2').text('Clinical Examination Notes:');
    doc.fontSize(11).fillColor('#0f172a').text(record.clinicalNotes);
    doc.moveDown(1);

    doc.fontSize(12).fillColor('#0891b2').text('Rx — Prescribed Medication & Dosage:');
    doc.fontSize(12).fillColor('#1e40af').text(record.prescription);

    doc.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Automated Email Notification Endpoint (Nodemailer)
app.post('/api/hms/notify-email', async (req, res) => {
  const { to, subject, text } = req.body;
  try {
    if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_email@gmail.com') {
      return res.json({ success: true, simulated: true, message: 'Email simulated (configure EMAIL_USER in .env for live SMTP)' });
    }
    await transporter.sendMail({
      from: `"PulseHMS Hospital" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text
    });
    res.json({ success: true, message: 'Email dispatched successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Razorpay Sandbox Order Endpoint
app.post('/api/bills/create-razorpay-order', async (req, res) => {
  try {
    const { amount } = req.body;
    if (!process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.includes('placeholder')) {
      return res.json({
        success: true,
        simulated: true,
        order: { id: `order_sim_${Date.now()}`, amount: amount * 100, currency: 'INR' }
      });
    }
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`
    });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// NIH Drug Registry Proxy
app.get('/api/hms/medication-lookup/:name', (req, res) => {
  const medicationName = req.params.name;
  const url = `https://rxnav.nlm.nih.gov/REST/drugs.json?name=${encodeURIComponent(medicationName)}`;
  https.get(url, (apiRes) => {
    let rawData = '';
    apiRes.on('data', chunk => { rawData += chunk; });
    apiRes.on('end', () => {
      try {
        const data = JSON.parse(rawData);
        const matches = [];
        data.drugGroup?.conceptGroup?.forEach(group => {
          group.conceptProperties?.forEach(prop => {
            matches.push({ name: prop.name, conceptId: prop.rxcui });
          });
        });
        res.json({ success: true, matches: matches.slice(0, 8) });
      } catch {
        res.json({ success: true, matches: [] });
      }
    });
  }).on('error', () => res.json({ success: true, matches: [] }));
});

// 5. Socket.io Real-Time Channel
io.on('connection', (socket) => {
  socket.on('join_consultation', (roomId) => {
    socket.join(roomId);
  });

  socket.on('send_message', (data) => {
    io.to(data.roomId).emit('receive_message', data);
  });
});

// Boot Server
server.listen(PORT, () => {
  console.log(`🚀 PulseHMS Server + Socket.io Online on http://localhost:${PORT}`);
});
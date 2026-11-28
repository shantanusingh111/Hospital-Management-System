import express from 'express';
import bcrypt from 'bcrypt';
import Patient from '../models/Patient.js'; // 🔥 CRITICAL FIX: Explicit relative extension mapping path

const router = express.Router();

// =========================================================================
// 🚀 1. POST /api/auth/register -> ACCOUNT REGISTRATION VECTOR
// =========================================================================
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, age, gender } = req.body;

    // Check if the target user email snapshot already exists inside MongoDB documents
    const existingUser = await Patient.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Identity credentials already registered to system database.' });
    }

    // Securely hash the text password data parameters
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Commit new registration mapping directly to the collection layer
    await Patient.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'patient',
      age: age || null,
      gender: gender || null
    });

    res.status(201).json({ 
      success: true, 
      message: 'Account identity securely synchronized to cluster database node.' 
    });
  } catch (error) {
    console.error("Registration Error Pipeline Exception:", error.message);
    res.status(500).json({ message: error.message });
  }
});

// =========================================================================
// 🚀 2. POST /api/auth/login -> GATEWAY INITIAL ACCESS AUTHENTICATION
// =========================================================================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Pull document record by target lowercase email identifier lookup
    const user = await Patient.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email address credentials.' });
    }

    // Decrypt and cross-examine password hash matches securely
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Secure verification password check mismatch.' });
    }

    // Forward complete session user tracking payload metadata streams to client state
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login Route Execution Crash Exception:", error.message);
    res.status(500).json({ message: error.message });
  }
});

export default router;
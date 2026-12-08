require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Cardiology',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 750,
    isAvailable: false,
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
];

async function seedDoctors() {
  try {
    await connectDB();

    let insertedCount = 0;

    for (const doc of SEED_DOCTORS) {
      const result = await Doctor.updateOne(
        { name: doc.name, specialization: doc.specialization },
        { $setOnInsert: doc },
        { upsert: true }
      );

      if (result.upsertedCount > 0) {
        insertedCount += 1;
      }
    }

    const totalDoctors = await Doctor.countDocuments();
    console.log(
      `Doctor seed complete. Inserted: ${insertedCount}, Total doctors in collection: ${totalDoctors}`
    );
  } catch (err) {
    console.error('Failed to seed doctors:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDoctors();

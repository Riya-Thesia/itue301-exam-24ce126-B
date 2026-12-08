const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Appointment = require('./models/Appointment');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedData = async () => {
  try {
    await connectDB();

    // Seed at least 3 doctors (one with isAvailable: false)
    const doctorsToSeed = [
      {
        name: 'Dr. Aarav Mehta',
        specialization: 'Cardiology',
        consultationFee: 800,
        isAvailable: true,
      },
      {
        name: 'Dr. Priya Sharma',
        specialization: 'Dermatology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Rohan Patel',
        specialization: 'Orthopedics',
        consultationFee: 650,
        isAvailable: true,
      },
      {
        name: 'Dr. Neha Desai',
        specialization: 'Pediatrics',
        consultationFee: 450,
        isAvailable: false, // Unavailable doctor for testing Task 4 rules
      },
    ];

    for (const doc of doctorsToSeed) {
      await Doctor.findOneAndUpdate(
        { name: doc.name, specialization: doc.specialization },
        { $setOnInsert: doc },
        { upsert: true, new: true }
      );
    }

    // Seed a doctor login account directly in MongoDB (role: 'doctor') linked to Dr. Aarav Mehta
    const primaryDoctorRecord = await Doctor.findOne({ name: 'Dr. Aarav Mehta' });
    const doctorEmail = 'doctor@medislot.com';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('doctor123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
        doctorId: primaryDoctorRecord ? primaryDoctorRecord._id : undefined,
      });
    } else if (primaryDoctorRecord && !existingDoctorUser.doctorId) {
      existingDoctorUser.doctorId = primaryDoctorRecord._id;
      await existingDoctorUser.save();
    }

    // Seed a sample patient login account for quick testing
    const patientEmail = 'patient@medislot.com';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('patient123', 10);
      await User.create({
        name: 'Riya Shah',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456789',
        role: 'patient',
      });
    }

    // Sync Appointment indexes (ensures partial unique slot-clash index is active)
    await Appointment.syncIndexes();

    const allDoctors = await Doctor.find();
    console.log(`Seed complete! Total doctors in DB: ${allDoctors.length}`);
    console.log('Demo Doctor Account : doctor@medislot.com / doctor123 (role: doctor)');
    console.log('Demo Patient Account: patient@medislot.com / patient123 (role: patient)');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedData();

const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const { auth, adminAuth } = require('../middleware/auth');

// Check in
router.post('/checkin', auth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if already checked in today
    const existingAttendance = await Attendance.findOne({
      userId: req.user._id,
      checkInTime: { $gte: today }
    });

    if (existingAttendance) {
      return res.status(400).json({ 
        success: false, 
        message: 'You have already checked in today' 
      });
    }

    // Determine status based on time
    const now = new Date();
    const hour = now.getHours();
    let status = 'present';
    
    if (hour >= 9 && hour < 12) {
      status = 'late';
    } else if (hour >= 12) {
      status = 'half-day';
    }

    // Create attendance record
    const attendance = new Attendance({
      userId: req.user._id,
      userName: req.user.name,
      checkInTime: now,
      status
    });

    await attendance.save();

    res.status(201).json({
      success: true,
      message: 'Checked in successfully',
      attendance
    });
  } catch (error) {
    console.error('Check in error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error checking in' 
    });
  }
});

// Check out
router.post('/checkout', auth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's attendance
    const attendance = await Attendance.findOne({
      userId: req.user._id,
      checkInTime: { $gte: today },
      checkOutTime: null
    });

    if (!attendance) {
      return res.status(400).json({ 
        success: false, 
        message: 'No active check-in found for today' 
      });
    }

    // Update checkout time
    attendance.checkOutTime = new Date();
    await attendance.save();

    res.json({
      success: true,
      message: 'Checked out successfully',
      attendance
    });
  } catch (error) {
    console.error('Check out error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error checking out' 
    });
  }
});

// Get today's attendance for current user
router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOne({
      userId: req.user._id,
      checkInTime: { $gte: today }
    });

    res.json({
      success: true,
      attendance
    });
  } catch (error) {
    console.error('Get today attendance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching attendance' 
    });
  }
});

// Get my attendance history
router.get('/my', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const attendance = await Attendance.find({ userId: req.user._id })
      .sort({ checkInTime: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments({ userId: req.user._id });

    res.json({
      success: true,
      attendance,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching attendance' 
    });
  }
});

// Get my stats
router.get('/my-stats', auth, async (req, res) => {
  try {
    const attendance = await Attendance.find({ userId: req.user._id });

    const stats = {
      totalDays: attendance.length,
      presentDays: attendance.filter(a => a.status === 'present').length,
      lateDays: attendance.filter(a => a.status === 'late').length,
      halfDays: attendance.filter(a => a.status === 'half-day').length,
      absentDays: 0,
      attendancePercentage: 0
    };

    if (stats.totalDays > 0) {
      stats.attendancePercentage = ((stats.presentDays + stats.lateDays + stats.halfDays) / stats.totalDays * 100).toFixed(2);
    }

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Get my stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching stats' 
    });
  }
});

// Get all attendance (Admin only)
router.get('/all', auth, adminAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const { userId, startDate, endDate } = req.query;
    
    const query = {};
    if (userId) query.userId = userId;
    if (startDate || endDate) {
      query.checkInTime = {};
      if (startDate) query.checkInTime.$gte = new Date(startDate);
      if (endDate) query.checkInTime.$lte = new Date(endDate);
    }

    const attendance = await Attendance.find(query)
      .sort({ checkInTime: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(query);

    res.json({
      success: true,
      attendance,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get all attendance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching attendance' 
    });
  }
});

// Get overall stats (Admin only)
router.get('/stats', auth, adminAuth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's attendance
    const todayAttendance = await Attendance.find({
      checkInTime: { $gte: today }
    });

    // Last 7 days data
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 6);
    last7Days.setHours(0, 0, 0, 0);

    const weeklyAttendance = await Attendance.find({
      checkInTime: { $gte: last7Days }
    });

    // Group by day for chart
    const weeklyData = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(last7Days);
      date.setDate(date.getDate() + i);
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);
      
      const count = weeklyAttendance.filter(a => 
        a.checkInTime >= dayStart && a.checkInTime <= dayEnd
      ).length;
      
      weeklyData.push({
        day: dayNames[date.getDay()],
        count
      });
    }

    // All time stats
    const allAttendance = await Attendance.find();
    
    const stats = {
      todayPresent: todayAttendance.length,
      presentCount: allAttendance.filter(a => a.status === 'present').length,
      lateCount: allAttendance.filter(a => a.status === 'late').length,
      absentCount: 0,
      avgAttendance: allAttendance.length > 0 ? 
        ((allAttendance.filter(a => a.status !== 'absent').length / allAttendance.length) * 100).toFixed(1) : 0,
      weeklyData
    };

    res.json({
      success: true,
      ...stats
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching stats' 
    });
  }
});

module.exports = router;

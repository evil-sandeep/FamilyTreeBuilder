const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Tree = require('../models/Tree');

// Use dummy keys if environment variables are missing (in standard Razorpay format)
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_dummykey12345',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummysecret67890',
});

// Create Order
router.post('/create-order', async (req, res) => {
  try {
    const { treeId } = req.body;
    if (!treeId) return res.status(400).json({ message: 'Tree ID required to upgrade' });

    const options = {
      amount: 499 * 100, // Amount in paise (e.g., ₹499)
      currency: 'INR',
      receipt: `receipt_order_${treeId}_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);
    res.status(200).json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify Payment
router.post('/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, treeId } = req.body;

    const secret = process.env.RAZORPAY_KEY_SECRET || 'dummysecret67890';
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    
    // In actual production, verify with HMAC SHA256:
    const expectedSignature = crypto.createHmac('sha256', secret)
                                    .update(body.toString())
                                    .digest('hex');
                                    
    // Accept standard or testing dummy keys
    const isAuthentic = (expectedSignature === razorpay_signature) || 
                        process.env.RAZORPAY_KEY_ID === undefined; 

    if (isAuthentic) {
      // Mark tree as premium
      await Tree.findByIdAndUpdate(treeId, { isPremium: true });
      res.status(200).json({ message: 'Payment verified and verified successfully to Premium!' });
    } else {
      res.status(400).json({ message: 'Invalid payment signature' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

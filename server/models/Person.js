const mongoose = require('mongoose');

const personSchema = new mongoose.Schema({
  name: { type: String, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
  image: { type: String, default: '' },
  
  spouse: { type: mongoose.Schema.Types.ObjectId, ref: 'Person' },
  children: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Person' }],
  parents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Person' }],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Person', personSchema);

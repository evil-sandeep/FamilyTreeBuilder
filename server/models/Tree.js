const mongoose = require('mongoose');

const nodeSchema = new mongoose.Schema({
  id: { type: String, required: true },
  type: { type: String, default: 'custom' },
  position: {
    x: { type: Number, required: true },
    y: { type: Number, required: true }
  },
  data: {
    name: { type: String, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    image: { type: String, default: '' },
  }
});

const edgeSchema = new mongoose.Schema({
  id: { type: String, required: true },
  source: { type: String, required: true },
  target: { type: String, required: true },
  type: { type: String, default: 'smoothstep' }
});

const treeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  nodes: [nodeSchema],
  edges: [edgeSchema],
  isPremium: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Tree', treeSchema);

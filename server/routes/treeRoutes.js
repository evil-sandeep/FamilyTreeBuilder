const express = require('express');
const router = express.Router();
const Tree = require('../models/Tree');

// Save a tree
router.post('/save', async (req, res) => {
  try {
    const { name, nodes, edges, id } = req.body;
    let tree;
    if (id) {
      tree = await Tree.findByIdAndUpdate(id, { name, nodes, edges, updatedAt: Date.now() }, { new: true });
    } else {
      tree = new Tree({ name, nodes, edges });
      await tree.save();
    }
    res.status(200).json(tree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Load a tree by ID
router.get('/:id', async (req, res) => {
  try {
    const tree = await Tree.findById(req.params.id);
    if (!tree) return res.status(404).json({ message: 'Tree not found' });
    res.status(200).json(tree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all trees
router.get('/', async (req, res) => {
  try {
    const trees = await Tree.find().sort({ updatedAt: -1 });
    res.status(200).json(trees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

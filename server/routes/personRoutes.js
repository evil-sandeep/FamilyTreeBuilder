const express = require('express');
const router = express.Router();
const Person = require('../models/Person');

// Create a person
router.post('/', async (req, res) => {
  try {
    const person = new Person(req.body);
    await person.save();
    res.status(201).json(person);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a child
router.post('/:id/child', async (req, res) => {
  try {
    const parentId = req.params.id;
    const child = new Person({ ...req.body, parents: [parentId] });
    await child.save();
    
    await Person.findByIdAndUpdate(parentId, { $push: { children: child._id } });
    
    // Also add to the other parent if spouse exists
    const parent = await Person.findById(parentId);
    if (parent.spouse) {
      await Person.findByIdAndUpdate(parent.spouse, { $push: { children: child._id } });
      await Person.findByIdAndUpdate(child._id, { $addToSet: { parents: parent.spouse } });
    }
    
    res.status(201).json(child);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a spouse
router.post('/:id/spouse', async (req, res) => {
  try {
    const personId = req.params.id;
    const spouse = new Person({ ...req.body, spouse: personId });
    await spouse.save();
    
    await Person.findByIdAndUpdate(personId, { spouse: spouse._id });
    
    res.status(201).json(spouse);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a parent
router.post('/:id/parent', async (req, res) => {
  try {
    const childId = req.params.id;
    const parent = new Person(req.body);
    await parent.save();
    
    await Person.findByIdAndUpdate(childId, { $push: { parents: parent._id } });
    await Person.findByIdAndUpdate(parent._id, { $push: { children: childId } });
    
    res.status(201).json(parent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get a recursive tree from a specific root ID (Optimized O(1) database calls)
router.get('/recursive/:id', async (req, res) => {
  try {
    const rootId = req.params.id;
    const allPeople = await Person.find().populate('spouse', 'name gender').lean();
    
    // Create a map for quick lookup
    const peopleMap = new Map();
    allPeople.forEach(p => peopleMap.set(p._id.toString(), p));

    const visited = new Set();

    const buildTree = (id) => {
      const personId = id.toString();
      if (visited.has(personId)) return null; // Avoid infinite loops
      visited.add(personId);

      const person = peopleMap.get(personId);
      if (!person) return null;

      const children = (person.children || [])
        .map(childId => buildTree(childId))
        .filter(child => child !== null);

      return {
        ...person,
        children
      };
    };

    const tree = buildTree(rootId);
    res.status(200).json(tree);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all people (flat list with populated refs)
router.get('/', async (req, res) => {
  try {
    const people = await Person.find()
      .populate('spouse', 'name gender')
      .populate('children', 'name gender')
      .populate('parents', 'name gender');
    
    res.status(200).json(people);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

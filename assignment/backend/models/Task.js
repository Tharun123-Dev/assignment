const mongoose = require('mongoose');
const S = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  completed: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('Task', S);

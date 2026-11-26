
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  deposit: {
    type: Number,
    required: true
  },
  description: {
    type: String
  },
  image: {
    type: String
  },
  tenure: {
    type: [Number],
    default: [3, 6, 12]
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Product", productSchema);

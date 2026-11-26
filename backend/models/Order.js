
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    pincode: { type: String, required: true }
  },

  items: [
    {
      productId: String,
      name: String,
      price: Number,
      deposit: Number,
      selectedTenure: Number,
      image: String
    }
  ],

  deliveryDate: {
    type: Date,
    required: true
  },

  totalRent: {
    type: Number,
    required: true
  },

  totalDeposit: {
    type: Number,
    required: true
  },

  initialAmount: {
    type: Number,
    required: true
  },

status: {
  type: String,
  enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
  default: "Pending"
},

accessTokenHash: {
  type: String,
  select: false
}

}, {
  timestamps: true
});

module.exports = mongoose.model("Order", orderSchema);

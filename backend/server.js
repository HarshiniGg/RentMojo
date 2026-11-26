
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Product = require("./models/Product");
const Order = require("./models/Order");

const app = express();

app.use(cors());
app.use(express.json());

 // ================= ADMIN AUTHENTICATION =================

function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Admin access denied. Please login."
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Admin access only."
      });
    }

    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired login session."
    });
  }
}


// Test route
app.get("/", (req, res) => {
  res.send("RentMojo Backend is Running!");
});

// ================= ADMIN LOGIN API =================

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      username !== process.env.ADMIN_USERNAME ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const token = jwt.sign(
      { username, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.status(200).json({
      message: "Admin login successful",
      token
    });

  } catch (error) {
    res.status(500).json({
      message: "Login failed",
      error: error.message
    });
  }
});


// ================= PRODUCTS API =================

// GET: Fetch all products
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find();
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add a new product
app.post("/api/products", verifyAdmin, async (req, res) => {
  try {
    const product = new Product(req.body);
    const savedProduct = await product.save();

    res.status(201).json({
      message: "Product added successfully",
      product: savedProduct
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET: Fetch one product by ID
app.get("/api/products/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE: Remove a product
app.delete("/api/products/:id", verifyAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= ORDERS API =================

// POST: Place a new order with secure access token
app.post("/api/orders", async (req, res) => {
  try {
    // Generate a unique, secure customer access token
    const accessToken = crypto.randomBytes(32).toString("hex");

    // Store only the SHA-256 hash in MongoDB
    const accessTokenHash = crypto
      .createHash("sha256")
      .update(accessToken)
      .digest("hex");

    // Create order
    const order = new Order({
      ...req.body,
      accessTokenHash
    });

    const savedOrder = await order.save();

    res.status(201).json({
      message: "Order placed successfully",
      order: savedOrder,
      accessToken
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
});
// PATCH: Update order status

// GET: Fetch all orders

// PATCH: Cancel an order (Customer)
// PATCH: Cancel an order using customer access token
app.patch("/api/orders/:id/cancel", async (req, res) => {
  try {
    const orderId = req.params.id;
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    if (!accessToken) {
      return res.status(401).json({
        message: "Customer access token is required."
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(accessToken)
      .digest("hex");

    const order = await Order.findOne({
      _id: orderId,
      accessTokenHash: tokenHash
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found or access denied."
      });
    }

    if (order.status !== "Pending") {
      return res.status(400).json({
        message: "Only Pending orders can be cancelled."
      });
    }

    order.status = "Cancelled";
    await order.save();

    res.status(200).json({
      message: "Order cancelled successfully",
      order
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ================= PROTECTED ADMIN ORDER APIs =================

// Admin: Fetch all orders
app.get("/api/admin/orders", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: Update order status
app.patch("/api/admin/orders/:id/status", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Shipped",
      "Delivered",
      "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// GET: Fetch one order using secure customer access token
app.get("/api/orders/:id", async (req, res) => {
  try {
    const orderId = req.params.id;
    const accessToken = req.headers.authorization?.replace("Bearer ", "");

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    if (!accessToken) {
      return res.status(401).json({
        message: "Order access token is required."
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(accessToken)
      .digest("hex");

   const order = await Order.findOne({
  _id: orderId,
  accessTokenHash: tokenHash
});
    if (!order) {
      return res.status(404).json({
        message: "Order not found or access denied."
      });
    }

    res.status(200).json(order);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// PATCH: Update order status (Admin)

// ================= START SERVER =================

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    app.listen(PORT, () => {
      console.log(`RentMojo server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Error:", error.message);
  });


import { useState, useEffect } from "react";
import Login from "./Login";
import {
  Search,
  ShoppingCart,
  Sofa,
  BedDouble,
  Refrigerator,
  Tv,
  ArrowRight,
  Truck,
  ShieldCheck,
  Headphones,
  Menu
} from "lucide-react";
import "./App.css";

// ================= PRODUCT DETAILS =================

function ProductDetails({ product, onBack, onAddToCart }) {
  const [tenure, setTenure] = useState(3);

  const rentalTotal = product.price * tenure;
  const grandTotal = rentalTotal + product.deposit;

  return (
    <div className="details-page">
      <button className="back-btn" onClick={onBack}>
        ← Back to Products
      </button>

      <div className="details-container">
        <div className="details-image">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="details-info">
          <span className="subtitle">{product.category}</span>
          <h1>{product.name}</h1>
          <p>{product.description}</p>

          <div className="details-price">
            ₹{product.price}
            <span>/ month</span>
          </div>

          <div className="detail-item">
            <strong>Security Deposit</strong>
            <span>₹{product.deposit}</span>
          </div>

          <h3>Select Rental Duration</h3>

          <div className="tenure-options">
            {product.tenure.map((months) => (
              <button
                key={months}
                className={
                  tenure === months ? "selected-tenure" : ""
                }
                onClick={() => setTenure(months)}
              >
                {months} Months
              </button>
            ))}
          </div>

          <div className="rental-summary">
            <h3>Rental Summary</h3>

            <div>
              <span>Monthly Rent</span>
              <strong>₹{product.price}</strong>
            </div>

            <div>
              <span>Duration</span>
              <strong>{tenure} Months</strong>
            </div>

            <div>
              <span>Total Rent</span>
              <strong>₹{rentalTotal}</strong>
            </div>

            <div>
              <span>Security Deposit</span>
              <strong>₹{product.deposit}</strong>
            </div>

            <div className="total-row">
              <span>Initial Amount</span>
              <strong>₹{grandTotal}</strong>
            </div>
          </div>

          <button
            className="details-add-btn"
            onClick={() => onAddToCart(product, tenure)}
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

// ================= SHOPPING CART =================

function CartPage({ items, onRemove, onBack, onCheckout }) {
  const totalRent = items.reduce(
    (sum, item) => sum + item.price * item.selectedTenure,
    0
  );

  const totalDeposit = items.reduce(
    (sum, item) => sum + item.deposit,
    0
  );

  return (
    <div className="cart-page">
      <button className="back-btn" onClick={onBack}>
        ← Continue Shopping
      </button>

      <h1>My Shopping Cart</h1>

      {items.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Add some products to start renting.</p>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-products">
            {items.map((item) => (
              <div className="cart-item" key={item.cartId}>
                <img src={item.image} alt={item.name} />

                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>₹{item.price} / month</p>
                  <p>
                    Rental Duration: {item.selectedTenure} months
                  </p>
                  <p>Deposit: ₹{item.deposit}</p>

                  <button
                    className="remove-btn"
                    onClick={() => onRemove(item.cartId)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>

            <div>
              <span>Total Rental</span>
              <strong>₹{totalRent}</strong>
            </div>

            <div>
              <span>Security Deposit</span>
              <strong>₹{totalDeposit}</strong>
            </div>

            <div className="cart-grand-total">
              <span>Initial Amount</span>
              <strong>₹{totalRent + totalDeposit}</strong>
            </div>

            <button
              className="checkout-btn"
              onClick={onCheckout}
              disabled={items.length === 0}
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================= CHECKOUT PAGE =================

function CheckoutPage({ items, onBack, onOrderComplete }) {
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    pincode: "",
    deliveryDate: ""
  });

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [confirmingOrder, setConfirmingOrder] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  const totalRent = items.reduce(
    (sum, item) => sum + item.price * item.selectedTenure,
    0
  );

  const totalDeposit = items.reduce(
    (sum, item) => sum + item.deposit,
    0
  );

  const initialAmount = totalRent + totalDeposit;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setCustomer((current) => ({
      ...current,
      [name]: value
    }));
  };

  // SAVE NEW ORDER TO MONGODB

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (placingOrder) return;

    try {
      setPlacingOrder(true);

      const orderData = {
        customer: {
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          address: customer.address,
          city: customer.city,
          pincode: customer.pincode
        },

        items: items.map((item) => ({
          productId: String(
            item._id || item.productId || item.cartId
          ),
          name: item.name,
          price: Number(item.price),
          deposit: Number(item.deposit || 0),
          selectedTenure: Number(item.selectedTenure),
          image: item.image || ""
        })),

        deliveryDate: customer.deliveryDate,
        totalRent,
        totalDeposit,
        initialAmount
      };

      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(orderData)
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to place order"
        );
      }

      if (!result.order || !result.order._id) {
        throw new Error("Order was saved but its ID was not returned.");
      }

      console.log("Order saved successfully:", result.order);

     
// Save the secure customer access token
sessionStorage.setItem(
  `orderToken_${result.order._id}`,
  result.accessToken
);

setPlacedOrder(result.order);
setOrderPlaced(true);
    } catch (error) {
      console.error("Order error:", error);
      alert("Unable to place order: " + error.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  // CONFIRM THE SAME SAVED ORDER

  const handleConfirmOrder = () => {
  alert(
    "Your order has been placed successfully! Our team will confirm it shortly."
  );
};
  // ORDER SUCCESS PAGE

  if (orderPlaced) {
    const order = placedOrder || {};

    return (
      <div className="checkout-success">
        <div className="success-card">

          <div className="success-icon">✓</div>

          <h1>Order Placed Successfully!</h1>

          <p>
            Thank you for choosing RentMojo.
            Your order has been saved successfully.
          </p>

          <div className="success-order-id">
            <strong>Order ID:</strong>
            <span>{order._id || "Processing..."}</span>
          </div>

          <div className="success-details">
            <h2>Customer Information</h2>

            <p>
              <strong>Name:</strong> {order.customer?.name}
            </p>

            <p>
              <strong>Phone:</strong> {order.customer?.phone}
            </p>

            <p>
              <strong>Email:</strong> {order.customer?.email}
            </p>

            <p>
              <strong>Address:</strong>{" "}
              {order.customer?.address}, {order.customer?.city} -{" "}
              {order.customer?.pincode}
            </p>

            <p>
              <strong>Delivery Date:</strong>{" "}
              {order.deliveryDate
                ? new Date(order.deliveryDate).toLocaleDateString("en-IN")
                : "Not available"}
            </p>
          </div>

          <div className="success-details">
            <h2>Rented Products</h2>

            {(order.items || items).map((item, index) => (
              <div
                className="success-product"
                key={item._id || index}
              >
                {item.image && (
                  <img src={item.image} alt={item.name} />
                )}

                <div>
                  <h3>{item.name}</h3>
                  <p>Monthly Rent: ₹{item.price}</p>
                  <p>Duration: {item.selectedTenure} months</p>
                  <p>Security Deposit: ₹{item.deposit}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="success-summary">
            <h2>Payment Summary</h2>

            <p>
              <span>Total Rental</span>
              <strong>₹{order.totalRent ?? totalRent}</strong>
            </p>

            <p>
              <span>Security Deposit</span>
              <strong>₹{order.totalDeposit ?? totalDeposit}</strong>
            </p>

            <p className="success-total">
              <span>Initial Amount</span>
              <strong>₹{order.initialAmount ?? initialAmount}</strong>
            </p>
          </div>

          <div className="success-status">
            Order Status: {order.status || "Pending"}
          </div>

          <div className="invoice-actions">

           <button
  type="button"
  className="checkout-btn"
  disabled
>
  Order Placed Successfully ✓
</button>
            <button
              type="button"
              className="download-invoice-btn"
              onClick={() => window.print()}
            >
              Download Invoice (PDF)
            </button>

            <button
              type="button"
              className="checkout-btn"
              onClick={onOrderComplete}
            >
              Continue Shopping
            </button>

          </div>
        </div>
      </div>
    );
  }

  // CHECKOUT FORM

  return (
    <div className="checkout-page">

      <button
        type="button"
        className="back-btn"
        onClick={onBack}
      >
        ← Back to Cart
      </button>

      <h1>Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="checkout-layout">

          <div className="checkout-form">
            <h2>Delivery Information</h2>

            <input
              name="name"
              type="text"
              placeholder="Full Name"
              value={customer.name}
              onChange={handleChange}
              required
            />

            <input
              name="phone"
              type="tel"
              placeholder="10-digit Phone Number"
              pattern="[0-9]{10}"
              maxLength={10}
              value={customer.phone}
              onChange={handleChange}
              required
            />

            <input
              name="email"
              type="email"
              placeholder="Email Address"
              value={customer.email}
              onChange={handleChange}
              required
            />

            <textarea
              name="address"
              placeholder="Full Delivery Address"
              value={customer.address}
              onChange={handleChange}
              required
            />

            <input
              name="city"
              type="text"
              placeholder="City"
              value={customer.city}
              onChange={handleChange}
              required
            />

            <input
              name="pincode"
              type="text"
              inputMode="numeric"
              placeholder="6-digit PIN Code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={customer.pincode}
              onChange={handleChange}
              required
            />

            <h2>Delivery Schedule</h2>

            <label htmlFor="deliveryDate">
              Preferred Delivery Date
            </label>

            <input
              id="deliveryDate"
              type="date"
              name="deliveryDate"
              min={new Date().toISOString().split("T")[0]}
              value={customer.deliveryDate}
              onChange={handleChange}
              required
            />
          </div>

          <div className="checkout-summary">
            <h2>Order Summary</h2>

            {items.map((item) => (
              <div
                className="checkout-order-item"
                key={item.cartId}
              >
                <h3>{item.name}</h3>
                <p>₹{item.price} / month</p>
                <p>
                  Duration: {item.selectedTenure} months
                </p>
                <p>
                  Rental: ₹{item.price * item.selectedTenure}
                </p>
                <p>Deposit: ₹{item.deposit}</p>
              </div>
            ))}

            <p>
              Total Rental: <strong>₹{totalRent}</strong>
            </p>

            <p>
              Security Deposit: <strong>₹{totalDeposit}</strong>
            </p>

            <h2>Initial Amount: ₹{initialAmount}</h2>

            <button
              type="submit"
              className="checkout-btn"
              disabled={placingOrder}
            >
              {placingOrder ? "Placing Order..." : "Place Order"}
            </button>

          </div>
        </div>
      </form>
    </div>
  );
}


// ================= MY ORDERS PAGE =================

function MyOrdersPage({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const orderKeys = Object.keys(sessionStorage).filter(
        (key) => key.startsWith("orderToken_")
      );

      const customerOrders = await Promise.all(
        orderKeys.map(async (key) => {
          const orderId = key.replace("orderToken_", "");
          const accessToken = sessionStorage.getItem(key);

          const response = await fetch(
            `http://localhost:5000/api/orders/${orderId}`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`
              }
            }
          );

          if (!response.ok) return null;

          return response.json();
        })
      );

      setOrders(
        customerOrders.filter(Boolean).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    try {
      setCancellingId(orderId);

      const accessToken = sessionStorage.getItem(
        `orderToken_${orderId}`
      );

      if (!accessToken) {
        throw new Error("Order access token not found.");
      }

      const response = await fetch(
        `http://localhost:5000/api/orders/${orderId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to cancel order.");
      }

      alert("Order cancelled successfully!");
      await fetchOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="my-orders-page">
      <button className="back-home-btn" onClick={onBack}>
        ← Back to Home
      </button>

      <h1>My Orders</h1>

      {loading && <p>Loading orders...</p>}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {!loading && !error && orders.length === 0 && (
        <p>You haven't placed any orders yet.</p>
      )}

      {!loading && !error && orders.map((order) => (
        <div className="order-card" key={order._id}>
          <div className="order-header">
            <h2>Order Details</h2>
            <span className="order-status">{order.status}</span>
          </div>

          <p><strong>Order ID:</strong> {order._id}</p>

          <div className="order-customer">
            <h3>Customer Information</h3>
            <p><strong>Name:</strong> {order.customer?.name}</p>
            <p><strong>Phone:</strong> {order.customer?.phone}</p>
            <p><strong>Email:</strong> {order.customer?.email}</p>
            <p>
              <strong>Address:</strong>{" "}
              {order.customer?.address}, {order.customer?.city} -{" "}
              {order.customer?.pincode}
            </p>
          </div>

          <h3>Rented Products</h3>

          {(order.items || []).map((item, index) => (
            <div className="order-product" key={item._id || index}>
              {item.image && (
                <img
                  src={item.image}
                  alt={item.name}
                  className="order-product-image"
                />
              )}

              <div>
                <h3>{item.name}</h3>
                <p>Monthly Rent: ₹{item.price}</p>
                <p>Tenure: {item.selectedTenure} months</p>
              </div>
            </div>
          ))}

          <div className="order-payment">
            <h3>Payment Summary</h3>
            <p>Total Rent: ₹{order.totalRent}</p>
            <p>Security Deposit: ₹{order.totalDeposit}</p>
            <h3>Initial Amount: ₹{order.initialAmount}</h3>
          </div>

          <div className="order-delivery">
            <h3>Delivery Information</h3>
            <p>
              Delivery Date:{" "}
              {order.deliveryDate
                ? new Date(order.deliveryDate).toLocaleDateString("en-IN")
                : "Not available"}
            </p>
            <p>
              Order Status: <strong>{order.status}</strong>
            </p>
          </div>

          {order.status === "Pending" && (
            <button
              className="remove-btn"
              disabled={cancellingId === order._id}
              onClick={() => handleCancelOrder(order._id)}
            >
              {cancellingId === order._id
                ? "Cancelling..."
                : "Cancel Order"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}


// ================= ADMIN DASHBOARD =================

function AdminDashboard({ token, onBack, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/admin/orders",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch orders");
      }

      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId, status) => {
    try {
      setUpdatingId(orderId);

      const response = await fetch(
        `http://localhost:5000/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update status");
      }

      await fetchOrders();
      alert("Order status updated successfully!");
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const countStatus = (status) =>
    orders.filter((order) => order.status === status).length;

  const filteredOrders = orders.filter((order) => {
    const name = order.customer?.name || "";
    const id = order._id || "";

    const matchesSearch =
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? "Not available"
      : parsedDate.toLocaleDateString("en-IN");
  };

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <div>
          <span className="admin-eyebrow">RENTMOJO MANAGEMENT</span>
          <h1>Admin Dashboard</h1>
          <p>Monitor orders and manage customer rentals.</p>
        </div>

        <div className="admin-header-actions">
          <button
            className="admin-refresh-btn"
            onClick={fetchOrders}
            disabled={loading}
          >
            ↻ Refresh
          </button>

          <button className="admin-back-btn" onClick={onBack}>
            ← Back to Home
          </button>

          <button className="admin-back-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-stats">
        {[
          ["Total Orders", orders.length],
          ["Pending Orders", countStatus("Pending")],
          ["Confirmed Orders", countStatus("Confirmed")],
          ["Shipped Orders", countStatus("Shipped")],
          ["Delivered Orders", countStatus("Delivered")],
          ["Cancelled Orders", countStatus("Cancelled")]
        ].map(([label, count]) => (
          <div className="admin-stat-card" key={label}>
            <p>{label}</p>
            <h2>{count}</h2>
          </div>
        ))}
      </div>

      <div className="admin-orders-section">
        <div className="admin-section-heading">
          <div>
            <h2>Manage Orders</h2>
            <p>View customer orders and update their status.</p>
          </div>

          <span className="admin-order-count">
            {filteredOrders.length} Orders
          </span>
        </div>

        <div className="admin-toolbar">
          <input
            type="search"
            placeholder="Search by customer name or order ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading && <p className="admin-message">Loading orders...</p>}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="admin-empty">
            <h3>No orders found</h3>
            <p>Try changing your search or status filter.</p>
          </div>
        )}

        {!loading && !error && filteredOrders.map((order) => (
          <div className="admin-order-card" key={order._id}>
            <div className="admin-order-top">
              <div>
                <span className="admin-order-label">ORDER ID</span>
                <p className="admin-order-id">{order._id}</p>
              </div>

              <span
                className={`admin-status-badge ${(order.status || "Pending").toLowerCase()}`}
              >
                {order.status || "Pending"}
              </span>
            </div>

            <div className="admin-order-content">
              <div className="admin-info-block">
                <h3>Customer Information</h3>
                <p><strong>Name:</strong> {order.customer?.name || "Not available"}</p>
                <p><strong>Phone:</strong> {order.customer?.phone || "Not available"}</p>
                <p><strong>Email:</strong> {order.customer?.email || "Not available"}</p>
                <p>
                  <strong>Address:</strong>{" "}
                  {[
                    order.customer?.address,
                    order.customer?.city,
                    order.customer?.pincode
                  ].filter(Boolean).join(", ") || "Not available"}
                </p>
              </div>

              <div className="admin-info-block">
                <h3>Rented Products</h3>

                {(order.items || []).map((item, index) => (
                  <div className="admin-product-item" key={item._id || index}>
                    {item.image && (
                      <img src={item.image} alt={item.name} />
                    )}

                    <div>
                      <strong>{item.name}</strong>
                      <p>Monthly Rent: ₹{item.price}</p>
                      <p>Duration: {item.selectedTenure} months</p>
                      <p>Deposit: ₹{item.deposit}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-order-bottom">
              <div className="admin-payment-info">
                <h3>Payment Summary</h3>
                <p>Total Rent: ₹{order.totalRent ?? 0}</p>
                <p>Security Deposit: ₹{order.totalDeposit ?? 0}</p>
                <strong>Initial Amount: ₹{order.initialAmount ?? 0}</strong>
              </div>

              <div className="admin-delivery-info">
                <h3>Delivery Information</h3>
                <p>Delivery Date: {formatDate(order.deliveryDate)}</p>
                <p>Current Status: <strong>{order.status}</strong></p>
              </div>
            </div>

            <div className="admin-status-control">
              <label htmlFor={`status-${order._id}`}>
                Update Order Status
              </label>

              <select
                id={`status-${order._id}`}
                value={order.status || "Pending"}
                disabled={
                  updatingId === order._id ||
                  order.status === "Cancelled"
                }
                onChange={(e) => updateStatus(order._id, e.target.value)}
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
              </select>

              {updatingId === order._id && <span>Updating...</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


// ================= MAIN APP =================

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [cartItems, setCartItems] = useState([]);

  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState(
  sessionStorage.getItem("adminToken") || ""
);

  const [selectedProduct, setSelectedProduct] = useState(null);

  const cartCount = cartItems.length;

  // FETCH PRODUCTS FROM MONGODB

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load products from the server."
          );
        }

        const data = await response.json();
        setProducts(data);

      } catch (err) {
        setError(err.message);

      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // FILTER PRODUCTS

  const filteredProducts = products.filter((product) => {
    const productName = (product.name || "").toLowerCase();

    const matchesSearch = productName.includes(
      search.toLowerCase()
    );

    const matchesCategory =
      category === "All" ||
      product.category === category;

    return matchesSearch && matchesCategory;
  });

  // ADD PRODUCT TO CART

  const handleAddToCart = (product, tenure) => {
    setCartItems((currentItems) => [
      ...currentItems,
      {
        ...product,
        selectedTenure: tenure,
        cartId: `${Date.now()}-${Math.random()}`
      }
    ]);

    setSelectedProduct(null);
    setShowCart(true);
  };

  // REMOVE PRODUCT FROM CART

  const handleRemoveFromCart = (cartId) => {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) => item.cartId !== cartId
      )
    );
  };

  // RETURN TO HOME

  const goHome = () => {
    setShowCart(false);
    setShowCheckout(false);
    setShowOrders(false);
    setShowAdmin(false);
    setSelectedProduct(null);
  };

  // MY ORDERS PAGE

  if (showOrders) {
    return <MyOrdersPage onBack={goHome} />;
  }

  // ADMIN DASHBOARD

 // ADMIN LOGIN AND DASHBOARD

if (showAdmin) {
  if (!adminToken) {
    return (
      <Login
        onLogin={(token) => {
          sessionStorage.setItem("adminToken", token);
          setAdminToken(token);
        }}
      />
    );
  }

  return (
    <AdminDashboard
      token={adminToken}
      onBack={goHome}
      onLogout={() => {
        sessionStorage.removeItem("adminToken");
        setAdminToken("");
      }}
    />
  );
}
  // CHECKOUT PAGE

  if (showCheckout) {
    return (
      <CheckoutPage
        items={cartItems}
        onBack={() => setShowCheckout(false)}
        onOrderComplete={() => {
          setCartItems([]);
          goHome();
        }}
      />
    );
  }

  // CART PAGE

  if (showCart) {
    return (
      <CartPage
        items={cartItems}
        onRemove={handleRemoveFromCart}
        onBack={() => setShowCart(false)}
        onCheckout={() => setShowCheckout(true)}
      />
    );
  }

  // PRODUCT DETAILS PAGE

  if (selectedProduct) {
    return (
      <ProductDetails
        product={selectedProduct}
        onBack={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />
    );
  }

  const categories = [
    { name: "Furniture", icon: Sofa },
    { name: "Bedroom", icon: BedDouble },
    { name: "Appliances", icon: Refrigerator },
    { name: "Electronics", icon: Tv }
  ];

  return (
    <div className="app">

      {/* NAVBAR */}

      <nav className="navbar">

        <a
          href="#home"
          className="logo"
          onClick={goHome}
        >
          Rent<span>Mojo</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#categories">Categories</a>
          <a href="#products">Products</a>
          <a href="#about">About Us</a>
        </div>

        <div className="nav-actions">

          <button
            className="login-btn"
            onClick={() => setShowOrders(true)}
          >
            My Orders
          </button>

          <button
            className="icon-button"
            aria-label="Shopping cart"
            onClick={() => setShowCart(true)}
          >
            <ShoppingCart size={21} />

            <span className="cart-count">
              {cartCount}
            </span>
          </button>

        </div>

        <button
          className="mobile-menu"
          aria-label="Menu"
        >
          <Menu />
        </button>

      </nav>

      <main>

        {/* HERO SECTION */}

        <section className="hero" id="home">

          <div className="hero-content">

            <span className="hero-tagline">
              LIVE BETTER. RENT SMARTER.
            </span>

            <h1>
              Your Dream Home,
              <br />
              <span>Without the Price Tag.</span>
            </h1>

            <p>
              Rent premium furniture and appliances at affordable monthly
              prices. Make your space feel like home.
            </p>

            <a className="hero-btn" href="#products">
              Explore Products <ArrowRight size={18} />
            </a>

            <div className="hero-benefits">

              <div>
                <strong>Flexible</strong>
                <span>Rental Plans</span>
              </div>

              <div>
                <strong>Easy</strong>
                <span>Delivery</span>
              </div>

              <div>
                <strong>Reliable</strong>
                <span>Support</span>
              </div>

            </div>

          </div>

          <div className="hero-image">

            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200"
              alt="Modern furnished living room"
            />

            <div className="hero-price">
              <span>Starting from</span>
              <strong>₹499/month</strong>
            </div>

          </div>

        </section>

        {/* CATEGORIES SECTION */}

        <section
          className="categories-section"
          id="categories"
        >

          <div className="section-heading">
            <span>EXPLORE BY CATEGORY</span>
            <h2>Find What You Need</h2>
          </div>

          <div className="category-grid">

            <button
              className={
                category === "All"
                  ? "category-card active"
                  : "category-card"
              }
              onClick={() => setCategory("All")}
            >
              <span>All</span>
              <strong>All Products</strong>
            </button>

            {categories.map(({ name, icon: CategoryIcon }) => (
              <button
                className={
                  category === name
                    ? "category-card active"
                    : "category-card"
                }
                key={name}
                onClick={() => setCategory(name)}
              >
                <CategoryIcon size={30} />
                <strong>{name}</strong>
              </button>
            ))}

          </div>

        </section>

        {/* PRODUCTS SECTION */}

        <section
          className="products-section"
          id="products"
        >

          <div className="section-heading">
            <span>OUR RENTAL COLLECTION</span>
            <h2>Popular Products</h2>
          </div>

          <div className="product-toolbar">

            <div className="search-box">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

          </div>

          {loading && (
            <p className="loading-message">
              Loading products...
            </p>
          )}

          {!loading && error && (
            <div className="error-message">
              <p>{error}</p>
              <p>
                Check that your backend server and MongoDB are running.
              </p>
            </div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <p className="empty-message">
              No products found. Add products to your MongoDB database or
              change your search.
            </p>
          )}

          {!loading && !error && filteredProducts.length > 0 && (

            <div className="product-grid">

              {filteredProducts.map((product) => (
                <article
                  className="product-card"
                  key={product._id}
                >

                  <button
                    className="product-image-button"
                    onClick={() =>
                      setSelectedProduct(product)
                    }
                    aria-label={`View ${product.name}`}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                    />
                  </button>

                  <div className="product-card-content">

                    <span className="product-category">
                      {product.category}
                    </span>

                    <h3>{product.name}</h3>

                    <p>{product.description}</p>

                    <div className="product-card-bottom">

                      <strong>
                        ₹{product.price}/month
                      </strong>

                      <button
                        className="view-product-btn"
                        onClick={() =>
                          setSelectedProduct(product)
                        }
                      >
                        View Details
                      </button>

                    </div>

                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

        {/* ABOUT SECTION */}

        <section
          className="about-section"
          id="about"
        >

          <div className="section-heading">
            <span>WHY RENTMOJO</span>
            <h2>Rent Simply. Live Comfortably.</h2>
          </div>

          <div className="about-grid">

            <div>
              <Truck size={30} />
              <h3>Convenient Delivery</h3>
              <p>
                Get your selected rental products delivered to your home.
              </p>
            </div>

            <div>
              <ShieldCheck size={30} />
              <h3>Flexible Rentals</h3>
              <p>
                Choose a rental duration that works for your needs.
              </p>
            </div>

            <div>
              <Headphones size={30} />
              <h3>Customer Support</h3>
              <p>
                Get assistance throughout your rental experience.
              </p>
            </div>

          </div>

        </section>

      </main>

      {/* FOOTER */}

      <footer className="footer">

        <div>
          <a
            href="#home"
            className="logo"
            onClick={goHome}
          >
            Rent<span>Mojo</span>
          </a>

          <p>Live better. Rent smarter.</p>
        </div>

        <div className="footer-links">
          <button onClick={() => setShowOrders(true)}>
            My Orders
          </button>

          <button onClick={() => setShowAdmin(true)}>
            Admin Dashboard
          </button>
        </div>

        <p>
          © {new Date().getFullYear()} RentMojo. All rights reserved.
        </p>

      </footer>

    </div>
  );
}

export default App;

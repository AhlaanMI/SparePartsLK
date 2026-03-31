const ROLES = {
  ADMIN: "admin",
  CUSTOMER: "customer",
};

const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
};

const VEHICLE_TYPES = [
  "Car",
  "Van",
  "SUV",
  "Truck",
  "Bus",
  "Motorcycle",
  "Three-Wheeler",
  "Lorry",
];

const REVIEW_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

const PRODUCT_CONDITION = {
  NEW: "new",
  USED: "used",
  REFURBISHED: "refurbished",
};

const PAYMENT_STATUS = {
  PENDING: "pending",
  COMPLETED: "completed",
  FAILED: "failed",
  REFUNDED: "refunded",
};

const PAYMENT_METHOD = {
  CASH_ON_DELIVERY: "cash_on_delivery",
  BANK_TRANSFER: "bank_transfer",
  CARD: "card",
};

module.exports = {
  ROLES,
  ORDER_STATUS,
  VEHICLE_TYPES,
  REVIEW_STATUS,
  PRODUCT_CONDITION,
  PAYMENT_STATUS,
  PAYMENT_METHOD,
};

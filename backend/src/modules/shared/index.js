const authRoutes = require('./routes/authRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const chatRoutes = require('./routes/chatRoutes');
const stripeRoutes = require('./routes/stripeRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const addressRoutes = require('./routes/addressRoutes');
const publicRoutes = require('./routes/publicRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const productTrackingRoutes = require('./routes/productTrackingRoutes');
const { createNotification } = require('./controllers/notificationController');

module.exports = {
  authRoutes,
  notificationRoutes,
  chatRoutes,
  stripeRoutes,
  uploadRoutes,
  addressRoutes,
  publicRoutes,
  categoryRoutes,
  reviewRoutes,
  productTrackingRoutes,
  createNotification,
};

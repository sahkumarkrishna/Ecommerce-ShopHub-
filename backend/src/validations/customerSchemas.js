const { z } = require('zod');

const addressSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).optional(),
  recipientName: z.string().min(1, 'Recipient name is required').max(100).optional(),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Valid phone number required').optional(),
  email: z.string().email('Valid email required').optional(),
  addressLine1: z.string().min(1, 'Address line 1 is required').max(255).optional(),
  addressLine: z.string().min(1, 'Address is required').max(255).optional(),
  street: z.string().min(1, 'Street is required').max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20).optional(),
  pincode: z.string().regex(/^\d{6}$/, 'Valid 6-digit pincode required').optional(),
  zipCode: z.string().max(20).optional(),
  country: z.string().max(100).optional().default('India'),
  type: z.enum(['billing', 'shipping', 'both', 'home', 'work']).optional().default('both'),
  isDefault: z.coerce.boolean().optional().default(false),
}).refine(
  (data) => data.addressLine1 || data.addressLine || data.street,
  { message: 'Address line 1, address, or street is required' }
).refine(
  (data) => data.postalCode || data.pincode || data.zipCode,
  { message: 'Postal code or pincode is required' }
);

const profileSchema = z.object({
  name: z.string().min(1, 'Name cannot be empty').max(100).optional(),
  email: z.string().email('Valid email required').optional(),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Valid phone number required').optional(),
  avatar: z.string().max(500).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  savedPaymentMethods: z.array(z.object({
    id: z.string().optional(),
    type: z.enum(['card', 'upi', 'netbanking', 'wallet']).optional(),
    last4: z.string().max(4).optional(),
    brand: z.string().max(50).optional(),
    upiId: z.string().max(100).optional(),
    label: z.string().max(100).optional(),
    isDefault: z.coerce.boolean().optional(),
  })).optional(),
  defaultShippingAddress: z.any().optional(),
});

const savedPaymentMethodSchema = z.object({
  type: z.enum(['card', 'upi', 'netbanking', 'wallet']),
  last4: z.string().max(4).optional(),
  brand: z.string().max(50).optional(),
  upiId: z.string().max(100).optional(),
  label: z.string().max(100).optional(),
  isDefault: z.coerce.boolean().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
});

const wishlistSchema = z.object({
  productId: z.coerce.number().int().min(1, 'Valid product ID is required'),
});

const orderItemSchema = z.object({
  product_id: z.coerce.number().int().min(1).optional(),
  product: z.coerce.number().int().min(1).optional(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').default(1),
  price: z.coerce.number().min(0).optional(),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  discount: z.coerce.number().min(0).optional(),
  variant: z.any().optional(),
}).refine(
  (data) => data.product_id || data.product,
  { message: 'Product ID is required' }
);

const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'Order must contain at least one item'),
  shippingAddress: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    addressLine: z.string().optional(),
    addressLine1: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional().default('India'),
  }).optional(),
  paymentMethod: z.enum([
    'upi', 'card', 'cod', 'netbanking', 'cash_on_delivery',
    'credit_card', 'debit_card', 'bank_transfer', 'wallet',
  ]).optional(),
  paymentDetails: z.object({
    upiId: z.string().optional(),
    cardNumber: z.string().optional(),
    cardExpiry: z.string().optional(),
    cvv: z.string().optional(),
    bank: z.string().optional(),
    cardName: z.string().optional(),
    cardBrand: z.string().optional(),
    status: z.string().optional(),
    transactionId: z.string().optional(),
  }).passthrough().optional(),
  notes: z.string().max(500).optional(),
  source: z.enum(['web', 'mobile', 'pos', 'phone']).optional().default('web'),
  couponCode: z.string().max(50).optional(),
});

const cancelOrderSchema = z.object({
  reason: z.string().max(500).optional(),
});

const addressIdParamSchema = z.object({
  addressId: z.coerce.number().int().min(1, 'Invalid address ID'),
});

const orderIdParamSchema = z.object({
  id: z.coerce.number().int().min(1, 'Invalid order ID'),
});

module.exports = {
  addressSchema,
  profileSchema,
  savedPaymentMethodSchema,
  changePasswordSchema,
  wishlistSchema,
  createOrderSchema,
  cancelOrderSchema,
  addressIdParamSchema,
  orderIdParamSchema,
};

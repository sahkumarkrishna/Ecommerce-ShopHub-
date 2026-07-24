const BaseModel = require('./base');

class Cart extends BaseModel {
  constructor() {
    super('carts');
  }

  async findByUser(userId) {
    let [carts] = await this.pool.query('SELECT * FROM carts WHERE user_id = ?', [userId]);
    if (!carts.length) {
      const [result] = await this.pool.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
      carts = await this.pool.query('SELECT * FROM carts WHERE id = ?', [result.insertId]);
      return carts[0];
    }
    return carts[0];
  }

  async getItems(cartId) {
    const [rows] = await this.pool.query('SELECT * FROM cart_items WHERE cart_id = ?', [cartId]);
    return rows;
  }

  async addItem(cartId, productId, quantity, price, variant = null) {
    const existing = await this.pool.query(
      'SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]
    );
    if (existing[0].length) {
      await this.pool.query(
        'UPDATE cart_items SET quantity = quantity + ? WHERE cart_id = ? AND product_id = ?',
        [quantity, cartId, productId]
      );
    } else {
      await this.pool.query(
        'INSERT INTO cart_items (cart_id, product_id, quantity, price, variant_name, variant_value) VALUES (?, ?, ?, ?, ?, ?)',
        [cartId, productId, quantity, price, variant?.name || null, variant?.value || null]
      );
    }
  }

  async updateItemQuantity(cartItemId, quantity) {
    await this.pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, cartItemId]);
  }

  async removeItem(cartItemId) {
    await this.pool.query('DELETE FROM cart_items WHERE id = ?', [cartItemId]);
  }

  async clearCart(cartId) {
    await this.pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    await this.pool.query('DELETE FROM wishlist_items WHERE cart_id = ?', [cartId]);
  }

  async getWishlist(cartId) {
    const [rows] = await this.pool.query('SELECT * FROM wishlist_items WHERE cart_id = ?', [cartId]);
    return rows;
  }

  async addToWishlist(cartId, productId) {
    const existing = await this.pool.query(
      'SELECT * FROM wishlist_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]
    );
    if (!existing[0].length) {
      await this.pool.query('INSERT INTO wishlist_items (cart_id, product_id) VALUES (?, ?)', [cartId, productId]);
    }
  }

  async removeFromWishlist(cartId, productId) {
    await this.pool.query('DELETE FROM wishlist_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
  }

  async getTotals(cartId) {
    const [rows] = await this.pool.query(
      'SELECT SUM(quantity) as totalItems, SUM(price * quantity) as totalPrice FROM cart_items WHERE cart_id = ?',
      [cartId]
    );
    return rows[0] || { totalItems: 0, totalPrice: 0 };
  }
}

module.exports = new Cart();

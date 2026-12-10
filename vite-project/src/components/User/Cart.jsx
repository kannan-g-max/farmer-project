import React from 'react';
import {
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  Sprout,
  CreditCard,
  Smartphone,
  Banknote,
  ArrowRight,
  Loader2,
  X,
  User,
} from 'lucide-react';
import { motion as Motion, AnimatePresence, MotionConfig } from 'motion/react';
import './Cart.css';
import './MarketFeed.css';
import { useProductImageFallback } from '../../shared/productImage';

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI', hint: 'Quick UPI transfer', Icon: Smartphone },
  { id: 'card', label: 'Card', hint: 'Credit or debit card', Icon: CreditCard },
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay when harvest arrives', Icon: Banknote },
];

export default function Cart({ cartItems, setCartItems, feedItems }) {
  const [showPayment, setShowPayment] = React.useState(false);
  const [paymentMethod, setPaymentMethod] = React.useState('upi');
  const [processing, setProcessing] = React.useState(false);

  // Synchronize cart items with feedItems to detect deletions and quantity changes
  React.useEffect(() => {
    if (!feedItems || feedItems.length === 0) return;

    let cartChanged = false;
    const validatedCart = cartItems.map(item => {
      const dbProd = feedItems.find(p => p.id === item.id);

      if (!dbProd || dbProd.inStock === false) {
        if (!item.isUnavailable) {
          cartChanged = true;
          return { ...item, isUnavailable: true, availableQuantity: 0 };
        }
        return item;
      }

      let updatedItem = { ...item };
      if (item.isUnavailable) {
        cartChanged = true;
        updatedItem.isUnavailable = false;
      }

      const latestAvail = Number(dbProd.quantity || 0);
      if (item.availableQuantity !== latestAvail) {
        cartChanged = true;
        updatedItem.availableQuantity = latestAvail;
      }

      if (item.quantity > latestAvail) {
        cartChanged = true;
        updatedItem.quantity = Math.max(1, latestAvail);
      }

      return updatedItem;
    });

    if (cartChanged) {
      setCartItems(validatedCart);
      localStorage.setItem('user_cart', JSON.stringify(validatedCart));
    }
  }, [feedItems, cartItems, setCartItems]);

  const updateQty = (id, change) => {
    const updated = cartItems.map(item =>
      item.id === id
        ? {
          ...item,
          quantity: Math.max(
            1,
            Math.min(item.availableQuantity || Number.MAX_SAFE_INTEGER, item.quantity + change)
          )
        }
        : item
    );
    setCartItems(updated);
    localStorage.setItem('user_cart', JSON.stringify(updated));
  };

  const removeItem = (id) => {
    const updated = cartItems.filter(item => item.id !== id);
    setCartItems(updated);
    localStorage.setItem('user_cart', JSON.stringify(updated));
  };

  // Exclude unavailable items from total bill
  const totalBill = cartItems.reduce((acc, item) => acc + (item.isUnavailable ? 0 : item.price * item.quantity), 0);
  const availableItemCount = cartItems.filter(item => !item.isUnavailable).length;
  const hasUnavailable = cartItems.some(item => item.isUnavailable);

  const handleCheckout = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert("Please login first!");
      return;
    }

    if (hasUnavailable) {
      alert("Some items in your cart are no longer available. Please remove them before checkout.");
      return;
    }

    setProcessing(true);

    try {
      for (const item of cartItems) {
        const response = await fetch(`http://localhost:8080/api/orders?productId=${item.id}&weight=${item.quantity}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.message || `Failed to place order for ${item.name}`);
        }
      }

      alert(`Payment successful via ${paymentMethod.toUpperCase()} and order placed!`);
      setCartItems([]);
      localStorage.setItem('user_cart', '[]');
      setShowPayment(false);
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to checkout');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="cart-view-container">
        <Motion.header
          className="cart-page-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="user-market-badge">
            <ShoppingCart size={14} aria-hidden="true" />
            <span>Fresh Basket</span>
          </div>
          <h2 className="cart-title-text">Shopping Cart</h2>
          <p className="cart-subtitle-text">
            Review your farm-fresh picks before placing your order.
          </p>
        </Motion.header>

        {cartItems.length === 0 ? (
          <Motion.div
            className="cart-empty-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <div className="cart-empty-illustration" aria-hidden="true">
              <ShoppingBag size={34} strokeWidth={1.9} />
              <span className="cart-empty-sprout">
                <Sprout size={16} />
              </span>
            </div>
            <h3>Your cart is waiting!</h3>
            <p>Explore fresh products from local farmers.</p>
          </Motion.div>
        ) : (
          <div className="cart-layout-grid">
            <div className="cart-items-wrapper">
              {hasUnavailable && (
                <div className="cart-warning-banner" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>
                    One or more items are out of stock or removed. Remove unavailable items before proceeding to checkout.
                  </span>
                </div>
              )}

              {cartItems.map((item, idx) => (
                <Motion.article
                  key={item.id}
                  className={`cart-item-card ${item.isUnavailable ? 'is-unavailable' : ''}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2), ease: 'easeOut' }}
                >
                  <div className="cart-prod-img-wrap">
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={useProductImageFallback}
                      className="cart-prod-img"
                    />
                  </div>

                  <div className="cart-details-info">
                    <h4 className={item.isUnavailable ? 'is-struck' : ''}>{item.name}</h4>
                    <p className="cart-farmer-lbl">
                      <User size={13} aria-hidden="true" />
                      <span>{item.farmer}</span>
                    </p>
                    <p className="cart-price-lbl">
                      ₹{item.price} / {item.unit || 'kg'}
                    </p>
                    {item.isUnavailable && (
                      <span className="cart-unavailable-badge">
                        <AlertTriangle size={12} aria-hidden="true" />
                        <span>Out of Stock / Deleted</span>
                      </span>
                    )}
                  </div>

                  <div className="cart-item-controls-col">
                    <div className={`qty-control-box ${item.isUnavailable ? 'is-disabled' : ''}`}>
                      <button
                        type="button"
                        className="qty-math-btn"
                        onClick={() => !item.isUnavailable && updateQty(item.id, -1)}
                        disabled={item.isUnavailable}
                        aria-label={`Decrease quantity for ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="qty-display-txt">
                        {item.isUnavailable ? '0' : item.quantity} {item.unit || 'kg'}
                      </span>
                      <button
                        type="button"
                        className="qty-math-btn"
                        onClick={() => !item.isUnavailable && updateQty(item.id, 1)}
                        disabled={item.isUnavailable}
                        aria-label={`Increase quantity for ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="cart-actions-right">
                      <p className="item-total-price">
                        ₹{item.isUnavailable ? 0 : item.price * item.quantity}
                      </p>
                      <button
                        type="button"
                        className="cart-remove-trigger"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </Motion.article>
              ))}
            </div>

            <Motion.aside
              className="cart-checkout-summary-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.06, ease: 'easeOut' }}
            >
              <h3>Order Summary</h3>

              <div className="cart-summary-rows">
                <div className="cart-summary-row">
                  <span>Available Items</span>
                  <strong>{availableItemCount} {availableItemCount === 1 ? 'item' : 'items'}</strong>
                </div>
                {hasUnavailable && (
                  <div className="cart-summary-row is-warning">
                    <span>Unavailable Items</span>
                    <strong>{cartItems.length - availableItemCount} excluded</strong>
                  </div>
                )}
              </div>

              <div className="cart-summary-divider" />

              <div className="checkout-total-row">
                <span>Total Payable</span>
                <strong>₹{totalBill}</strong>
              </div>

              <Motion.button
                type="button"
                className="cart-checkout-btn"
                disabled={hasUnavailable}
                onClick={() => {
                  if (hasUnavailable) {
                    alert("Please remove unavailable items first.");
                  } else {
                    setShowPayment(true);
                  }
                }}
                whileHover={hasUnavailable ? {} : { y: -1 }}
                whileTap={hasUnavailable ? {} : { scale: 0.98 }}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Motion.button>
            </Motion.aside>
          </div>
        )}

        <AnimatePresence>
          {showPayment && (
            <Motion.div
              className="user-modal-overlay"
              onClick={() => !processing && setShowPayment(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Motion.div
                className="user-modal-card cart-payment-modal"
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="cart-payment-title"
              >
                <div className="user-modal-header">
                  <div>
                    <span className="user-modal-category-pill">Order Confirmation</span>
                    <h3 id="cart-payment-title">Payment Method</h3>
                  </div>
                  <button
                    type="button"
                    className="user-modal-close-btn"
                    onClick={() => !processing && setShowPayment(false)}
                    disabled={processing}
                    aria-label="Close payment modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="user-modal-body">
                  <p className="cart-payment-subtitle">
                    Select how you would like to complete this order:
                  </p>

                  <div className="cart-payment-options" role="radiogroup" aria-label="Payment method">
                    {PAYMENT_OPTIONS.map((option) => {
                      const isSelected = paymentMethod === option.id;
                      const IconComponent = option.Icon;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`cart-payment-option ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => setPaymentMethod(option.id)}
                          disabled={processing}
                        >
                          <span className="cart-payment-icon" aria-hidden="true">
                            <IconComponent size={19} />
                          </span>
                          <span className="cart-payment-meta">
                            <strong>{option.label}</strong>
                            <span>{option.hint}</span>
                          </span>
                          <span className="cart-payment-radio" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="cart-payable-box">
                    <span>Payable Amount</span>
                    <strong>₹{totalBill}</strong>
                  </div>
                </div>

                <div className="user-modal-footer">
                  <button
                    type="button"
                    className="user-modal-cancel-btn"
                    onClick={() => setShowPayment(false)}
                    disabled={processing}
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="button"
                    className="user-modal-primary-btn"
                    onClick={handleCheckout}
                    disabled={processing}
                    whileHover={processing ? {} : { y: -1 }}
                    whileTap={processing ? {} : { scale: 0.98 }}
                  >
                    {processing ? (
                      <>
                        <Loader2 size={16} className="user-market-spin" aria-hidden="true" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>Pay & Place Order</span>
                    )}
                  </Motion.button>
                </div>
              </Motion.div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

package com.kiran.flipkart.service;

import com.kiran.flipkart.model.CartItem;
import com.kiran.flipkart.model.Order;
import com.kiran.flipkart.model.OrderItem;
import com.kiran.flipkart.model.Product;
import com.kiran.flipkart.repository.CartItemRepository;
import com.kiran.flipkart.repository.OrderRepository;
import com.kiran.flipkart.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Checkout logic. Placing an order is a single database transaction:
 * every cart line is checked against live stock, stock is decremented,
 * the order + its items are saved, and the cart is cleared. If any
 * line cannot be fulfilled, the whole transaction rolls back and the
 * client gets a 400 with a clear message — no partial orders, no
 * negative stock.
 */
@Service
public class OrderService {

    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final OrderRepository orders;

    public OrderService(CartItemRepository cartItems, ProductRepository products,
                        OrderRepository orders) {
        this.cartItems = cartItems;
        this.products = products;
        this.orders = orders;
    }

    @Transactional
    public Order placeOrder(Long userId) {
        List<CartItem> cart = cartItems.findByUserId(userId);
        if (cart.isEmpty()) {
            throw new IllegalStateException("Cart is empty — add items before placing an order");
        }

        Order order = new Order(userId, BigDecimal.ZERO);
        BigDecimal total = BigDecimal.ZERO;

        for (CartItem line : cart) {
            Product product = products.findById(line.getProductId())
                    .orElseThrow(() -> new NoSuchElementException(
                            "Product not found: " + line.getProductId()));

            if (product.getStockQuantity() < line.getQuantity()) {
                throw new IllegalStateException(
                        "Insufficient stock for '" + product.getName() + "': requested "
                        + line.getQuantity() + ", available " + product.getStockQuantity());
            }

            product.setStockQuantity(product.getStockQuantity() - line.getQuantity());
            products.save(product);

            BigDecimal lineTotal = product.getPrice()
                    .multiply(BigDecimal.valueOf(line.getQuantity()));
            total = total.add(lineTotal);
            order.addItem(new OrderItem(product.getId(), line.getQuantity(), product.getPrice()));
        }

        order.setTotalAmount(total);
        Order saved = orders.save(order);
        cartItems.deleteByUserId(userId);
        return saved;
    }
}

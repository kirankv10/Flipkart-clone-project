package com.kiran.flipkart.controller;

import com.kiran.flipkart.model.CartItem;
import com.kiran.flipkart.model.Product;
import com.kiran.flipkart.repository.CartItemRepository;
import com.kiran.flipkart.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartItemRepository cartItems;
    private final ProductRepository products;

    public CartController(CartItemRepository cartItems, ProductRepository products) {
        this.cartItems = cartItems;
        this.products = products;
    }

    @GetMapping
    public List<CartItem> list(@RequestParam Long userId) {
        return cartItems.findByUserId(userId);
    }

    /**
     * Add a product to the cart. If the product is already in the cart,
     * the quantity is increased instead of adding a duplicate row.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartItem add(@Valid @RequestBody CartItem incoming) {
        Product product = products.findById(incoming.getProductId())
                .orElseThrow(() -> new NoSuchElementException(
                        "Product not found: " + incoming.getProductId()));
        if (incoming.getQuantity() > product.getStockQuantity()) {
            throw new IllegalStateException(
                    "Insufficient stock for '" + product.getName() + "': requested "
                    + incoming.getQuantity() + ", available " + product.getStockQuantity());
        }
        return cartItems.findByUserIdAndProductId(incoming.getUserId(), incoming.getProductId())
                .map(existing -> {
                    existing.setQuantity(existing.getQuantity() + incoming.getQuantity());
                    return cartItems.save(existing);
                })
                .orElseGet(() -> cartItems.save(incoming));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id, @RequestParam Long userId) {
        CartItem item = cartItems.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Cart item not found: " + id));
        if (!item.getUserId().equals(userId)) {
            throw new IllegalStateException("Cart item " + id + " does not belong to user " + userId);
        }
        cartItems.delete(item);
    }
}

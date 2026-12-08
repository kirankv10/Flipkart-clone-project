package com.kiran.flipkart;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kiran.flipkart.model.CartItem;
import com.kiran.flipkart.model.Product;
import com.kiran.flipkart.repository.CartItemRepository;
import com.kiran.flipkart.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Smoke tests for the public API, running against an in-memory H2
 * database (see src/test/resources/application.properties). data.sql is
 * disabled in tests — each test seeds exactly what it needs.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository products;

    @Autowired
    private CartItemRepository cartItems;

    private Product earphones;

    @BeforeEach
    void seed() {
        earphones = products.save(new Product(
                "boAt BassHeads 100 Wired Earphones",
                "In-ear wired earphones with mic",
                new BigDecimal("399.00"), 10, "electronics", null, 4.3));
        products.save(new Product(
                "Atomic Habits by James Clear",
                "Habit-building bestseller",
                new BigDecimal("599.00"), 5, "books", null, 4.8));
    }

    @Test
    void listProductsReturnsSeededData() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)))
                .andExpect(jsonPath("$.content[0].name").exists());
    }

    @Test
    void listProductsFilteredByCategory() throws Exception {
        mockMvc.perform(get("/api/products").param("category", "books"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].category").value("books"));
    }

    @Test
    void getOneProduct() throws Exception {
        mockMvc.perform(get("/api/products/" + earphones.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("boAt BassHeads 100 Wired Earphones"))
                .andExpect(jsonPath("$.price").value(399.00));
    }

    @Test
    void getMissingProductReturns404() throws Exception {
        mockMvc.perform(get("/api/products/999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void createProductWithNegativePriceReturns400() throws Exception {
        Product bad = new Product("Bad Product", "negative price",
                new BigDecimal("-1.00"), 1, "electronics", null, null);
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bad)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createProductReturns201() throws Exception {
        Product good = new Product("Mi 43-inch 4K Smart TV", "4K HDR smart TV",
                new BigDecimal("24999.00"), 3, "electronics", null, 4.2);
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(good)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists());
    }

    @Test
    void healthEndpointIsUp() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void placeOrderFromEmptyCartReturns400() throws Exception {
        mockMvc.perform(post("/api/orders").param("userId", "42"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void placeOrderDecrementsStockAndClearsCart() throws Exception {
        cartItems.save(new CartItem(7L, earphones.getId(), 2));

        mockMvc.perform(post("/api/orders").param("userId", "7"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmount").value(798.00))
                .andExpect(jsonPath("$.status").value("PLACED"));

        mockMvc.perform(get("/api/cart").param("userId", "7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/products/" + earphones.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(8));
    }

    @Test
    void placeOrderWithInsufficientStockReturns400() throws Exception {
        cartItems.save(new CartItem(9L, earphones.getId(), 999));

        mockMvc.perform(post("/api/orders").param("userId", "9"))
                .andExpect(status().isBadRequest());

        // stock must be untouched after the failed order
        mockMvc.perform(get("/api/products/" + earphones.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(10));
    }

    @Test
    void deleteMissingCartItemReturns404() throws Exception {
        mockMvc.perform(delete("/api/cart/999999").param("userId", "1"))
                .andExpect(status().isNotFound());
    }
}

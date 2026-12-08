package com.kiran.flipkart.controller;

import com.kiran.flipkart.model.Product;
import com.kiran.flipkart.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductRepository products;

    public ProductController(ProductRepository products) {
        this.products = products;
    }

    /** List products, paginated. Optional ?category= filters by category name. */
    @GetMapping
    public Page<Product> list(
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        if (category != null && !category.isBlank()) {
            return products.findByCategory(category, pageable);
        }
        return products.findAll(pageable);
    }

    @GetMapping("/{id}")
    public Product getOne(@PathVariable Long id) {
        return products.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product create(@Valid @RequestBody Product product) {
        product.setId(null); // never trust a client-supplied id on create
        return products.save(product);
    }

    @PutMapping("/{id}")
    public Product update(@PathVariable Long id, @Valid @RequestBody Product incoming) {
        Product existing = products.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + id));
        existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        existing.setPrice(incoming.getPrice());
        existing.setStockQuantity(incoming.getStockQuantity());
        existing.setCategory(incoming.getCategory());
        existing.setImageUrl(incoming.getImageUrl());
        existing.setRating(incoming.getRating());
        return products.save(existing);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        if (!products.existsById(id)) {
            throw new NoSuchElementException("Product not found: " + id);
        }
        products.deleteById(id);
    }
}

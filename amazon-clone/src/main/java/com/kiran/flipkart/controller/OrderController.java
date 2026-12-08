package com.kiran.flipkart.controller;

import com.kiran.flipkart.model.Order;
import com.kiran.flipkart.repository.OrderRepository;
import com.kiran.flipkart.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final OrderRepository orders;

    public OrderController(OrderService orderService, OrderRepository orders) {
        this.orderService = orderService;
        this.orders = orders;
    }

    /**
     * Place an order from the user's cart. Stock is checked and
     * decremented in one transaction; insufficient stock (or an empty
     * cart) returns 400 — see GlobalExceptionHandler.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order placeOrder(@RequestParam Long userId) {
        return orderService.placeOrder(userId);
    }

    @GetMapping
    public List<Order> listByUser(@RequestParam Long userId) {
        return orders.findByUserIdOrderByCreatedAtDesc(userId);
    }
}

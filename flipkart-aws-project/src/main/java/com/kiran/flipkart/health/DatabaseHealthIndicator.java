package com.kiran.flipkart.health;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Runs a cheap {@code SELECT 1} against the database on every health
 * check. Actuator merges this into /actuator/health: the overall
 * status is UP only when the database answers. A health check that
 * cannot fail is useless — this one fails (503) when the DB is down,
 * which is what the deploy workflow's {@code curl -f} step and the
 * CloudWatch alarms rely on.
 */
@Component("database")
public class DatabaseHealthIndicator implements HealthIndicator {

    private final JdbcTemplate jdbc;

    public DatabaseHealthIndicator(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Health health() {
        try {
            Integer result = jdbc.queryForObject("SELECT 1", Integer.class);
            if (result != null && result == 1) {
                return Health.up().withDetail("database", "SELECT 1 OK").build();
            }
            return Health.down().withDetail("database", "unexpected SELECT 1 result").build();
        } catch (Exception ex) {
            return Health.down(ex).withDetail("database", "unreachable").build();
        }
    }
}

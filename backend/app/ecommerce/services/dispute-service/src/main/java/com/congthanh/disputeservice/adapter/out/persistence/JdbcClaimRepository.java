package com.congthanh.disputeservice.adapter.out.persistence;

import com.congthanh.disputeservice.application.port.out.ClaimRepository;
import com.congthanh.disputeservice.domain.model.OrderClaim;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

@Component
class JdbcClaimRepository implements ClaimRepository {

    private static final String COLUMNS = """
            id, order_id, customer_id, type, description, status, resolution_note, resolved_by, created_at, updated_at""";

    private final JdbcClient jdbc;

    JdbcClaimRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<OrderClaim> find(String id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM order_claims WHERE id = :id")
                .param("id", Long.parseLong(id)).query((rs, i) -> claim(rs)).optional();
    }

    @Override
    public Optional<OrderClaim> findOpenByOrder(String orderId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM order_claims WHERE order_id = :o AND status = 'OPEN'")
                .param("o", orderId).query((rs, i) -> claim(rs)).optional();
    }

    @Override
    public List<OrderClaim> byCustomer(String customerId, int limit) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM order_claims WHERE customer_id = :c ORDER BY created_at DESC LIMIT :limit")
                .param("c", customerId).param("limit", limit).query((rs, i) -> claim(rs)).list();
    }

    @Override
    public List<OrderClaim> byStatus(OrderClaim.Status status, int limit) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM order_claims WHERE status = :s ORDER BY created_at LIMIT :limit")
                .param("s", status.name()).param("limit", limit).query((rs, i) -> claim(rs)).list();
    }

    @Override
    public void insert(OrderClaim c) {
        jdbc.sql("""
                        INSERT INTO order_claims (%s)
                        VALUES (:id, :o, :c, :type, :description, :status, :note, :by, :createdAt, :updatedAt)""".formatted(COLUMNS))
                .param("id", Long.parseLong(c.id())).param("o", c.orderId()).param("c", c.customerId())
                .param("type", c.type().name()).param("description", c.description()).param("status", c.status().name())
                .param("note", c.resolutionNote()).param("by", c.resolvedBy())
                .param("createdAt", Timestamp.from(c.createdAt())).param("updatedAt", Timestamp.from(c.updatedAt()))
                .update();
    }

    @Override
    public void update(OrderClaim c) {
        jdbc.sql("""
                        UPDATE order_claims SET status = :status, resolution_note = :note, resolved_by = :by,
                               updated_at = :updatedAt
                        WHERE id = :id""")
                .param("id", Long.parseLong(c.id())).param("status", c.status().name()).param("note", c.resolutionNote())
                .param("by", c.resolvedBy()).param("updatedAt", Timestamp.from(c.updatedAt()))
                .update();
    }

    private static OrderClaim claim(ResultSet rs) throws SQLException {
        return OrderClaim.rehydrate(String.valueOf(rs.getLong("id")), rs.getString("order_id"), rs.getString("customer_id"),
                OrderClaim.Type.valueOf(rs.getString("type")), rs.getString("description"),
                OrderClaim.Status.valueOf(rs.getString("status")), rs.getString("resolution_note"),
                rs.getString("resolved_by"), rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("updated_at").toInstant());
    }
}

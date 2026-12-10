package com.congthanh.paymentservice.adapter.out.persistence;

import com.congthanh.paymentservice.application.port.out.SavedMethodRepository;
import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

@Component
class JdbcSavedMethodRepository implements SavedMethodRepository {

    private static final String COLUMNS = """
            id, customer_id, provider, provider_customer_ref, provider_method_ref, brand, last4, exp_month, exp_year,
            is_default, created_at""";

    private final JdbcClient jdbc;

    JdbcSavedMethodRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<SavedPaymentMethod> byCustomer(String customerId) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM saved_payment_methods WHERE customer_id = :c ORDER BY created_at, id")
                .param("c", customerId).query((rs, i) -> method(rs)).list();
    }

    @Override
    public Optional<SavedPaymentMethod> find(Long id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM saved_payment_methods WHERE id = :id")
                .param("id", id).query((rs, i) -> method(rs)).optional();
    }

    @Override
    public Optional<SavedPaymentMethod> findByProviderMethod(String provider, String providerMethodRef) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM saved_payment_methods WHERE provider = :p AND provider_method_ref = :m")
                .param("p", provider).param("m", providerMethodRef).query((rs, i) -> method(rs)).optional();
    }

    @Override
    public boolean ownsToken(String customerId, String token) {
        String[] parts = token.split(":", 2);
        if (parts.length != 2) {
            return false;
        }
        return jdbc.sql("""
                        SELECT count(*) FROM saved_payment_methods
                        WHERE customer_id = :c AND provider_customer_ref = :pc AND provider_method_ref = :pm""")
                .param("c", customerId).param("pc", parts[0]).param("pm", parts[1])
                .query(Long.class).single() > 0;
    }

    @Override
    public Optional<String> providerCustomerOf(String customerId, String provider) {
        return jdbc.sql("SELECT provider_customer_ref FROM payment_customers WHERE customer_id = :c AND provider = :p")
                .param("c", customerId).param("p", provider).query(String.class).optional();
    }

    @Override
    public void saveProviderCustomer(String customerId, String provider, String providerCustomerRef) {
        jdbc.sql("""
                        INSERT INTO payment_customers (customer_id, provider, provider_customer_ref, created_at)
                        VALUES (:c, :p, :ref, now()) ON CONFLICT (customer_id, provider) DO NOTHING""")
                .param("c", customerId).param("p", provider).param("ref", providerCustomerRef).update();
    }

    @Override
    public void insert(SavedPaymentMethod m) {
        jdbc.sql("""
                        INSERT INTO saved_payment_methods (%s)
                        VALUES (:id, :c, :p, :pc, :pm, :brand, :last4, :expMonth, :expYear, :isDefault, :createdAt)""".formatted(COLUMNS))
                .param("id", m.id()).param("c", m.customerId()).param("p", m.provider()).param("pc", m.providerCustomerRef())
                .param("pm", m.providerMethodRef()).param("brand", m.brand()).param("last4", m.last4())
                .param("expMonth", m.expMonth()).param("expYear", m.expYear()).param("isDefault", m.isDefault())
                .param("createdAt", Timestamp.from(m.createdAt()))
                .update();
    }

    @Override
    public void delete(Long id) {
        jdbc.sql("DELETE FROM saved_payment_methods WHERE id = :id").param("id", id).update();
    }

    @Override
    public void setDefault(String customerId, Long id) {
        jdbc.sql("UPDATE saved_payment_methods SET is_default = false WHERE customer_id = :c AND is_default")
                .param("c", customerId).update();
        jdbc.sql("UPDATE saved_payment_methods SET is_default = true WHERE customer_id = :c AND id = :id")
                .param("c", customerId).param("id", id).update();
    }

    private static SavedPaymentMethod method(ResultSet rs) throws SQLException {
        return new SavedPaymentMethod(rs.getLong("id"), rs.getString("customer_id"), rs.getString("provider"),
                rs.getString("provider_customer_ref"), rs.getString("provider_method_ref"), rs.getString("brand"),
                rs.getString("last4"), rs.getInt("exp_month"), rs.getInt("exp_year"), rs.getBoolean("is_default"),
                rs.getTimestamp("created_at").toInstant());
    }
}

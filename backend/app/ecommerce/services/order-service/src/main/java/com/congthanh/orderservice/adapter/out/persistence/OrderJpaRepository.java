package com.congthanh.orderservice.adapter.out.persistence;

import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

interface OrderJpaRepository extends JpaRepository<OrderEntity, Long> {

    @EntityGraph(attributePaths = "lines")
    Optional<OrderEntity> findWithLinesById(Long id);

    @EntityGraph(attributePaths = "lines")
    Optional<OrderEntity> findByOrderCode(String orderCode);

    @EntityGraph(attributePaths = "lines")
    List<OrderEntity> findByCustomerIdOrderByPlacedAtDesc(String customerId, Limit limit);

    @EntityGraph(attributePaths = "lines")
    List<OrderEntity> findByStatusAndPlacedAtBeforeOrderByPlacedAt(String status, Instant before, Limit limit);

    @Query("""
            select o.id from OrderEntity o
            where (:status is null or o.status = :status) and (:customerId is null or o.customerId = :customerId)
            order by o.placedAt desc, o.id desc""")
    List<Long> searchIds(@Param("status") String status, @Param("customerId") String customerId, Pageable page);

    @Query("""
            select count(o) from OrderEntity o
            where (:status is null or o.status = :status) and (:customerId is null or o.customerId = :customerId)""")
    long countMatching(@Param("status") String status, @Param("customerId") String customerId);

    @EntityGraph(attributePaths = "lines")
    List<OrderEntity> findAllWithLinesByIdIn(Collection<Long> ids);
}

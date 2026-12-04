package com.congthanh.promotionservice.adapter.out.persistence;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

interface PromotionJpaRepository extends JpaRepository<PromotionEntity, Long> {

    Optional<PromotionEntity> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PromotionEntity p where p.code = :code")
    Optional<PromotionEntity> lockByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PromotionEntity p where p.id = :id")
    Optional<PromotionEntity> lockById(Long id);

    @Query("""
            select p from PromotionEntity p
            where (:active is null or p.active = :active) and (:codePrefix is null or p.code like concat(:codePrefix, '%'))
            order by p.id desc""")
    List<PromotionEntity> search(Boolean active, String codePrefix, Pageable page);

    @Query("""
            select count(p) from PromotionEntity p
            where (:active is null or p.active = :active) and (:codePrefix is null or p.code like concat(:codePrefix, '%'))""")
    long countMatching(Boolean active, String codePrefix);
}

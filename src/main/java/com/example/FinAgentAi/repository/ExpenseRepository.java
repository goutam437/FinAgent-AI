package com.example.FinAgentAi.repository;

import com.example.FinAgentAi.model.Category;
import com.example.FinAgentAi.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findAllByUser_Id(Long userId);

    Optional<Expense> findByIdAndUser_Id(Long id, Long userId);

    List<Expense> findByUser_IdAndCategory(Long userId, Category category);

    List<Expense> findByUser_IdAndExpenseDateBetween(Long userId, LocalDate startDate, LocalDate endDate);

    List<Expense> findByUser_IdAndCategoryAndExpenseDateBetween(
            Long userId,
            Category category,
            LocalDate startDate,
            LocalDate endDate
    );

    @Query("""
            SELECT e.category AS category, SUM(e.amount) AS totalSpending
            FROM Expense e
            WHERE e.user.id = :userId
            GROUP BY e.category
            ORDER BY e.category
            """)
    List<CategorySpending> findCategoryWiseSpendingByUserId(Long userId);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.user.id = :userId")
    Double findTotalSpendingByUserId(Long userId);
}

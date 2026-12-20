package com.example.FinAgentAi.repository;

import com.example.FinAgentAi.model.Category;
import com.example.FinAgentAi.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByCategory(Category category);

    List<Expense> findByExpenseDateBetween(LocalDate startDate, LocalDate endDate);

    List<Expense> findByCategoryAndExpenseDateBetween(
            Category category,
            LocalDate startDate,
            LocalDate endDate
    );

    @Query("""
            SELECT e.category AS category, SUM(e.amount) AS totalSpending
            FROM Expense e
            GROUP BY e.category
            ORDER BY e.category
            """)
    List<CategorySpending> findCategoryWiseSpending();

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e")
    Double findTotalSpending();
}

package com.example.FinAgentAi.ai;

import com.example.FinAgentAi.model.Category;
import com.example.FinAgentAi.model.Expense;
import com.example.FinAgentAi.repository.CategorySpending;
import com.example.FinAgentAi.repository.ExpenseRepository;
import com.example.FinAgentAi.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Component
@RequiredArgsConstructor
public class ExpenseTools {

    private final ExpenseRepository expenseRepository;
    private final CurrentUserService currentUserService;

    @Tool(description = "Fetch all recorded expenses.")
    public List<Expense> getAllExpenses() {
        return expenseRepository.findAllByUser_Id(currentUserService.getRequiredUser().getId());
    }

    @Tool(description = "Fetch expenses for one category.")
    public List<Expense> getExpensesByCategory(
            @ToolParam(description = "Category name, such as FOOD or TRAVEL") String category
    ) {
        return expenseRepository.findByUser_IdAndCategory(
                currentUserService.getRequiredUser().getId(), parseCategory(category));
    }

    @Tool(description = "Fetch expenses between two inclusive dates.")
    public List<Expense> getExpensesBetweenDates(
            @ToolParam(description = "Start date in yyyy-MM-dd format") String startDate,
            @ToolParam(description = "End date in yyyy-MM-dd format") String endDate
    ) {
        LocalDate start = LocalDate.parse(startDate);
        LocalDate end = LocalDate.parse(endDate);
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("endDate must be on or after startDate.");
        }
        return expenseRepository.findByUser_IdAndExpenseDateBetween(
                currentUserService.getRequiredUser().getId(), start, end);
    }

    @Tool(description = "Calculate the total amount spent across all recorded expenses.")
    public Double getTotalSpending() {
        return expenseRepository.findTotalSpendingByUserId(currentUserService.getRequiredUser().getId());
    }

    @Tool(description = """
            Find the top three spending categories and unusual expenses.
            An unusual expense is more than twice the average amount of all recorded expenses.
            """)
    public SpendingInsights getTopSpendingCategoriesAndAnomalies() {
        Long userId = currentUserService.getRequiredUser().getId();
        List<CategorySpending> topCategories = expenseRepository.findCategoryWiseSpendingByUserId(userId).stream()
                .sorted(Comparator.comparing(CategorySpending::getTotalSpending).reversed())
                .limit(3)
                .toList();

        List<Expense> expenses = expenseRepository.findAllByUser_Id(userId);
        double average = expenses.stream().mapToDouble(Expense::getAmount).average().orElse(0);
        List<Expense> anomalies = expenses.stream()
                .filter(expense -> average > 0 && expense.getAmount() > average * 2)
                .sorted(Comparator.comparing(Expense::getAmount).reversed())
                .limit(5)
                .toList();
        return new SpendingInsights(topCategories, anomalies, average);
    }

    private Category parseCategory(String category) {
        try {
            return Category.valueOf(category.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Unknown expense category: " + category, exception);
        }
    }

    public record SpendingInsights(
            List<CategorySpending> topCategories,
            List<Expense> unusualExpenses,
            double averageExpenseAmount
    ) {
    }
}

package com.example.FinAgentAi.service;

import com.example.FinAgentAi.exception.ResourceNotFoundException;
import com.example.FinAgentAi.model.Category;
import com.example.FinAgentAi.model.Expense;
import com.example.FinAgentAi.repository.CategorySpending;
import com.example.FinAgentAi.repository.ExpenseRepository;
import com.example.FinAgentAi.security.CurrentUserService;
import com.opencsv.CSVReader;
import com.opencsv.CSVReaderBuilder;
import com.opencsv.exceptions.CsvValidationException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final CurrentUserService currentUserService;

    public Expense createExpense(Expense expense) {
        expense.setId(null);
        expense.setUser(currentUserService.getRequiredUser());
        return expenseRepository.save(expense);
    }

    public List<Expense> getExpenses(Category category, LocalDate startDate, LocalDate endDate) {
        if ((startDate == null) != (endDate == null)) {
            throw new IllegalArgumentException("Both startDate and endDate must be provided together.");
        }
        if (startDate != null && endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("endDate must be on or after startDate.");
        }

        Long userId = currentUserService.getRequiredUser().getId();
        if (category != null && startDate != null) {
            return expenseRepository.findByUser_IdAndCategoryAndExpenseDateBetween(
                    userId, category, startDate, endDate);
        }
        if (category != null) {
            return expenseRepository.findByUser_IdAndCategory(userId, category);
        }
        if (startDate != null) {
            return expenseRepository.findByUser_IdAndExpenseDateBetween(userId, startDate, endDate);
        }
        return expenseRepository.findAllByUser_Id(userId);
    }

    public Expense getExpense(Long id) {
        Long userId = currentUserService.getRequiredUser().getId();
        return expenseRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found with id: " + id));
    }

    @Transactional
    public Expense updateExpense(Long id, Expense updatedExpense) {
        Expense expense = getExpense(id);
        expense.setTitle(updatedExpense.getTitle());
        expense.setAmount(updatedExpense.getAmount());
        expense.setCategory(updatedExpense.getCategory());
        expense.setExpenseDate(updatedExpense.getExpenseDate());
        expense.setDescription(updatedExpense.getDescription());
        return expenseRepository.save(expense);
    }

    public void deleteExpense(Long id) {
        Expense expense = getExpense(id);
        expenseRepository.delete(expense);
    }

    public ExpenseSummary getSummary() {
        Long userId = currentUserService.getRequiredUser().getId();
        return new ExpenseSummary(expenseRepository.findTotalSpendingByUserId(userId),
                expenseRepository.findCategoryWiseSpendingByUserId(userId));
    }

    @Transactional
    public CsvImportResult importExpenses(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("A non-empty CSV file is required.");
        }

        List<Expense> validExpenses = new ArrayList<>();
        var user = currentUserService.getRequiredUser();
        List<String> errors = new ArrayList<>();
        int rejectedCount = 0;
        int lineNumber = 1;
        Set<String> requiredHeaders = Set.of("date", "title", "amount", "category", "description");

        try (CSVReader reader = new CSVReaderBuilder(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)).build()) {
            String[] header = reader.readNext();
            if (header == null) {
                throw new IllegalArgumentException("The CSV file is empty.");
            }

            Map<String, Integer> columnIndexes = new HashMap<>();
            for (int index = 0; index < header.length; index++) {
                columnIndexes.putIfAbsent(header[index].trim().toLowerCase(Locale.ROOT), index);
            }
            if (!columnIndexes.keySet().containsAll(requiredHeaders)) {
                throw new IllegalArgumentException(
                        "CSV header must include date,title,amount,category,description.");
            }

            String[] row;
            while (true) {
                try {
                    row = reader.readNext();
                } catch (CsvValidationException exception) {
                    lineNumber++;
                    rejectedCount++;
                    errors.add("Line " + lineNumber + ": malformed CSV row.");
                    break;
                }
                if (row == null) {
                    break;
                }
                lineNumber++;
                if (row.length == 1 && row[0].isBlank()) {
                    continue;
                }

                try {
                    Expense expense = parseExpenseRow(row, columnIndexes);
                    expense.setUser(user);
                    validExpenses.add(expense);
                } catch (IllegalArgumentException exception) {
                    rejectedCount++;
                    errors.add("Line " + lineNumber + ": " + exception.getMessage());
                }
            }
        } catch (IOException exception) {
            throw new IllegalArgumentException("Unable to read the uploaded CSV file.", exception);
        } catch (CsvValidationException exception) {
            throw new IllegalArgumentException("Unable to read the CSV header.", exception);
        }

        if (!validExpenses.isEmpty()) {
            expenseRepository.saveAll(validExpenses);
        }
        return new CsvImportResult(validExpenses.size(), rejectedCount, errors);
    }

    private Expense parseExpenseRow(String[] row, Map<String, Integer> columnIndexes) {
        String date = getColumn(row, columnIndexes, "date");
        String title = getColumn(row, columnIndexes, "title");
        String amount = getColumn(row, columnIndexes, "amount");
        String category = getColumn(row, columnIndexes, "category");
        String description = getColumn(row, columnIndexes, "description");

        if (date.isBlank() || title.isBlank() || amount.isBlank() || category.isBlank()) {
            throw new IllegalArgumentException("date, title, amount, and category are required.");
        }

        try {
            double parsedAmount = Double.parseDouble(amount);
            if (!Double.isFinite(parsedAmount) || parsedAmount <= 0) {
                throw new IllegalArgumentException("amount must be a positive number.");
            }
            return Expense.builder()
                    .expenseDate(LocalDate.parse(date))
                    .title(title)
                    .amount(parsedAmount)
                    .category(Category.valueOf(category.toUpperCase(Locale.ROOT)))
                    .description(description.isBlank() ? null : description)
                    .build();
        } catch (java.time.format.DateTimeParseException exception) {
            throw new IllegalArgumentException("date must use ISO format yyyy-MM-dd.");
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("amount must be a valid number.");
        } catch (IllegalArgumentException exception) {
            if (exception.getMessage() != null
                    && (exception.getMessage().startsWith("amount must")
                    || exception.getMessage().startsWith("date must"))) {
                throw exception;
            }
            throw new IllegalArgumentException("category must be a valid expense category.");
        }
    }

    private String getColumn(String[] row, Map<String, Integer> columnIndexes, String column) {
        int index = columnIndexes.get(column);
        return index < row.length && row[index] != null ? row[index].trim() : "";
    }

    public record ExpenseSummary(Double totalSpending, List<CategorySpending> categoryBreakdown) {
    }

    public record CsvImportResult(int importedCount, int rejectedCount, List<String> errors) {
    }
}

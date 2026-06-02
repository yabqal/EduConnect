using EduConnect.Data;
using EduConnect.Dtos;
using EduConnect.Models;
using EduConnect.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EduConnect.Services;

public class CategoryService : ICategoryService
{
    private readonly PgDbContext _context;

    public CategoryService(PgDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<CategoryResponseDto>> GetAllAsync(bool includeInactive = false)
    {
        var query = _context.Categories.AsNoTracking();
        if (!includeInactive)
            query = query.Where(c => c.IsActive);

        var categories = await query
            .OrderBy(c => c.Name)
            .ToListAsync();

        return categories.Select(Map);
    }

    public async Task<CategoryResponseDto> CreateAsync(CreateCategoryDto dto)
    {
        var name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new InvalidOperationException("Category name is required.");

        var exists = await _context.Categories.AnyAsync(c => c.Name == name);
        if (exists)
            throw new InvalidOperationException("Category already exists.");

        var category = new Category
        {
            Name = name,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();
        return Map(category);
    }

    public async Task<CategoryResponseDto> UpdateAsync(Guid id, UpdateCategoryDto dto)
    {
        var category = await _context.Categories.FirstOrDefaultAsync(c => c.CategoryId == id)
            ?? throw new KeyNotFoundException("Category not found.");

        var name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new InvalidOperationException("Category name is required.");

        var exists = await _context.Categories.AnyAsync(c => c.CategoryId != id && c.Name == name);
        if (exists)
            throw new InvalidOperationException("Another category with this name already exists.");

        category.Name = name;
        if (dto.IsActive.HasValue)
            category.IsActive = dto.IsActive.Value;
        category.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Map(category);
    }

    public async Task DeactivateAsync(Guid id)
    {
        var category = await _context.Categories.FirstOrDefaultAsync(c => c.CategoryId == id)
            ?? throw new KeyNotFoundException("Category not found.");

        category.IsActive = false;
        category.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    public async Task<bool> ExistsAsync(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return false;
        return await _context.Categories.AnyAsync(c => c.Name == name && c.IsActive);
    }

    private static CategoryResponseDto Map(Category category) => new()
    {
        CategoryId = category.CategoryId,
        Name = category.Name,
        IsActive = category.IsActive
    };
}

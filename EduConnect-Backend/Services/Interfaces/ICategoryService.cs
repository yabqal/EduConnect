using EduConnect.Dtos;

namespace EduConnect.Services.Interfaces;

public interface ICategoryService
{
    Task<IEnumerable<CategoryResponseDto>> GetAllAsync(bool includeInactive = false);
    Task<CategoryResponseDto> CreateAsync(CreateCategoryDto dto);
    Task<CategoryResponseDto> UpdateAsync(Guid id, UpdateCategoryDto dto);
    Task DeactivateAsync(Guid id);
    Task<bool> ExistsAsync(string name);
}

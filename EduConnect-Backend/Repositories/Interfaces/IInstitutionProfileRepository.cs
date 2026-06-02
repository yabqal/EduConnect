using EduConnect.Models;

namespace EduConnect.Repositories.Interfaces;

public interface IInstitutionProfileRepository
{
    Task<IEnumerable<InstitutionProfile>> GetAllAsync();
    Task<InstitutionProfile?> GetByUserIdAsync(Guid userId);
    Task<InstitutionProfile?> GetByIdAsync(Guid id);
    Task<InstitutionProfile> CreateAsync(InstitutionProfile profile);
    Task<InstitutionProfile> UpdateAsync(InstitutionProfile profile);
}

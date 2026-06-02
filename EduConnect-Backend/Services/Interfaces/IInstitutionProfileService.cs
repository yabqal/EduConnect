using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface IInstitutionProfileService
{
    Task<IEnumerable<InstitutionProfile>> GetAllProfilesAsync();
    Task<InstitutionProfile?> GetProfileByIdAsync(Guid id);
    Task<InstitutionProfile?> GetProfileByUserIdAsync(Guid userId);
    Task<InstitutionProfile> SubmitVerificationAsync(Guid userId, SubmitVerificationDto dto);
    Task<InstitutionProfile> SubmitVerificationWithDocumentAsync(Guid userId, SubmitVerificationDto dto, IFormFile document);
    Task<bool> IsActiveDocumentAsync(Guid profileId, string fileName);
    Task<InstitutionProfile> ReviewInstitutionAsync(Guid id, string reviewerName, ReviewInstitutionDto dto);
    Task<UserResponseDto> ReviewInstructorAsync(Guid institutionUserId, Guid instructorId, ReviewInstructorDto dto);
    Task<InstitutionStatsDto> GetInstitutionStatsAsync(Guid userId);
}

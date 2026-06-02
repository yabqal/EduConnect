using EduConnect.Dtos;
using EduConnect.Models;

namespace EduConnect.Services.Interfaces;

public interface ICertificateService
{
    Task<IEnumerable<Certificate>> GetCertificatesByLearnerAsync(Guid learnerId);
    Task<Certificate?> GetCertificateByIdAsync(Guid id);
    Task<CertificateVerificationDto?> VerifyCertificateAsync(string verificationCode);
    Task<CertificateEligibilityDto> GetEligibilityAsync(Guid learnerId, Guid courseId);
    Task<Certificate> IssueCertificateAsync(Guid learnerId, Guid courseId);
    Task<Certificate> GenerateCertificateAsync(GenerateCertificateDto dto);
    Task<byte[]> DownloadCertificatePdfAsync(Guid certificateId, Guid learnerId);
}

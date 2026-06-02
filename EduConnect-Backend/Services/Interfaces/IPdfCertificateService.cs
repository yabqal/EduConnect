namespace EduConnect.Services.Interfaces;

public interface IPdfCertificateService
{
    byte[] GenerateCertificatePdf(
        string learnerName,
        string courseTitle,
        DateTime issueDate,
        string verificationCode
    );
}
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using EduConnect.Services.Interfaces;

namespace EduConnect.Services;

public class PdfCertificateService : IPdfCertificateService
{
    public byte[] GenerateCertificatePdf(
        string learnerName,
        string courseTitle,
        DateTime issueDate,
        string verificationCode)
    {
        QuestPDF.Settings.License = LicenseType.Community;

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(40);
                page.PageColor(Colors.White);

                page.Content().Column(column =>
                {
                    column.Spacing(20);

                    column.Item().AlignCenter().Text("CERTIFICATE")
                        .FontSize(36)
                        .Bold()
                        .FontColor(Colors.Blue.Darken2);

                    column.Item().AlignCenter().Text("OF COMPLETION")
                        .FontSize(24)
                        .SemiBold();

                    column.Item().PaddingTop(30);

                    column.Item().AlignCenter().Text("This certificate is proudly presented to")
                        .FontSize(18);

                    column.Item().AlignCenter().Text(learnerName)
                        .FontSize(32)
                        .Bold()
                        .Underline();

                    column.Item().AlignCenter().Text("for successfully completing")
                        .FontSize(18);

                    column.Item().AlignCenter().Text(courseTitle)
                        .FontSize(28)
                        .Bold()
                        .FontColor(Colors.Blue.Medium);

                    column.Item().PaddingTop(20);

                    column.Item().AlignCenter().Text(
                        $"Issued on {issueDate:MMMM dd, yyyy}")
                        .FontSize(16);

                    column.Item().PaddingTop(40);

                    column.Item().Row(row =>
                    {
                        row.RelativeItem().Column(col =>
                        {
                            col.Item().LineHorizontal(1);
                            col.Item().AlignCenter().Text("EduConnect");
                        });

                        row.RelativeItem();

                        row.RelativeItem().Column(col =>
                        {
                            col.Item().LineHorizontal(1);
                            col.Item().AlignCenter().Text("Authorized Signature");
                        });
                    });

                    column.Item().PaddingTop(20);

                    column.Item().AlignCenter().Text(
                        $"Verification Code: {verificationCode}")
                        .FontSize(12)
                        .FontColor(Colors.Grey.Darken1);
                });
            });
        });

        return document.GeneratePdf();
    }
}
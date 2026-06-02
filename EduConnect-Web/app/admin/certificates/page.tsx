import CertificateRegistry from "@/components/certificates/CertificateRegistry";

export default function AdminCertificatesPage() {
  return (
    <CertificateRegistry
      title="Certificates"
      description="Review, generate, and filter certificates by course, learner, issue date, and delivery mode."
    />
  );
}

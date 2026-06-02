using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using EduConnect.Enums;

namespace EduConnect.Models;

public class User
{
        [Key]
        public Guid Id { get; set; }

        [StringLength(200)]
        public required string FullName { get; set; }

        [EmailAddress]
        public required string Email { get; set; }

        public string? PhoneNumber { get; set; }

        public required string PasswordHash { get; set; }

        public UserRole Role { get; set; } = UserRole.Learner;

        public InstitutionStatus Verified { get; set; } = InstitutionStatus.Pending;

        public string? VerifiedBy { get; set; }

        [ForeignKey("InstitutionProfile")]
        public Guid? InstitutionProfileId { get; set; }

        public bool IsActive { get; set; } = true;

        public bool IsEmailVerified { get; set; } = false;

        public DateTime? EmailVerifiedAt { get; set; }

        public int FailedLoginCount { get; set; } = 0;

        public DateTime? LockoutUntil { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; }
}
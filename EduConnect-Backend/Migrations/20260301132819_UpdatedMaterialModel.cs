using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EduConnect.Migrations
{
    /// <inheritdoc />
    public partial class UpdatedMaterialModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "ModuleStatus",
                table: "Materials",
                newName: "MimeType");

            migrationBuilder.AddColumn<string>(
                name: "FileName",
                table: "Materials",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<long>(
                name: "FileSize",
                table: "Materials",
                type: "bigint",
                nullable: false,
                defaultValue: 0L);

            migrationBuilder.AddColumn<string>(
                name: "MaterialStatus",
                table: "Materials",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FileName",
                table: "Materials");

            migrationBuilder.DropColumn(
                name: "FileSize",
                table: "Materials");

            migrationBuilder.DropColumn(
                name: "MaterialStatus",
                table: "Materials");

            migrationBuilder.RenameColumn(
                name: "MimeType",
                table: "Materials",
                newName: "ModuleStatus");
        }
    }
}

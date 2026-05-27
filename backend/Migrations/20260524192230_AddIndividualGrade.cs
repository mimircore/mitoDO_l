using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MitoDO.Migrations
{
    /// <inheritdoc />
    public partial class AddIndividualGrade : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<float>(
                name: "IndividualGrade",
                table: "Subjects",
                type: "REAL",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IndividualGrade",
                table: "Subjects");
        }
    }
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MitoDO.Migrations
{
    /// <inheritdoc />
    public partial class AddGoalGrade : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<float>(
                name: "GoalGrade",
                table: "Subjects",
                type: "REAL",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "GoalGrade",
                table: "Subjects");
        }
    }
}

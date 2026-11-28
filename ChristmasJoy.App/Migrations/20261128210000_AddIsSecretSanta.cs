using Microsoft.EntityFrameworkCore.Migrations;

namespace ChristmasJoy.App.Migrations
{
    public partial class AddIsSecretSanta : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsSecretSanta",
                table: "Users",
                nullable: false,
                defaultValue: false);

            // existing participants keep taking part: everyone except admins was in the pool before
            migrationBuilder.Sql("UPDATE Users SET IsSecretSanta = 1 WHERE IsAdmin = 0");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // SQLite cannot drop columns in EF Core 2.1; rebuild the table manually if this is ever needed.
            migrationBuilder.Sql("SELECT 1");
        }
    }
}

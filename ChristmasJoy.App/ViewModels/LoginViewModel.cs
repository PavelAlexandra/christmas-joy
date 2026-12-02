using System.ComponentModel.DataAnnotations;

namespace ChristmasJoy.App.ViewModels
{
  public class LoginViewModel
  {
    [Required(ErrorMessage = "Email cannot be empty")]
    [EmailAddress(ErrorMessage = "Invalid email address")]
    public string Email { get; set; }

    [Required(ErrorMessage = "Password cannot be empty")]
    public string Password { get; set; }
  }
}

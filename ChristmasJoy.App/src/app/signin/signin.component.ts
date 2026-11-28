import { Component } from '@angular/core';
import { MicrosoftAuthService } from '../services/microsoft-auth.service';

/** Default sign-in screen for signed-out visitors on "/": Sign in with Microsoft. */
@Component({
  standalone: false,
  selector: 'signin',
  templateUrl: './signin.component.html',
  // shares the festive look of the password login page
  styleUrls: ['../login/login.component.css', './signin.component.css']
})
export class SigninComponent {
  constructor(public microsoft: MicrosoftAuthService) { }
}

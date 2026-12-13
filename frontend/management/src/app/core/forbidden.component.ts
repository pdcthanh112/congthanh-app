import { Component, inject } from '@angular/core';
import { AuthService } from './auth.service';

/** Tài khoản đăng nhập được nhưng không có role ADMIN. */
@Component({
  selector: 'app-forbidden',
  standalone: true,
  template: `
    <div class="card">
      <h2>Access denied</h2>
      <p>Account {{ auth.username() }} does not have admin access (ADMIN role required).</p>
      <button type="button" (click)="auth.logout()">Sign out</button>
    </div>
  `,
})
export class ForbiddenComponent {
  readonly auth = inject(AuthService);
}

import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NoticeService } from './catalog/notice.service';
import { AuthService } from './core/auth.service';

/** Khung trang quản trị: sidebar menu theo nhóm nghiệp vụ, thanh trên có người dùng đăng nhập, thông báo. */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly notices = inject(NoticeService);
  /** Sidebar trên màn hình hẹp mở dạng ngăn kéo; màn hình rộng luôn hiện. */
  readonly menuOpen = signal(false);
  readonly navGroups = [
    {
      label: 'Catalog',
      items: [
        { path: '/products', label: 'Products' },
        { path: '/categories', label: 'Categories' },
        { path: '/brands', label: 'Brands' },
        { path: '/tags', label: 'Tag' },
        { path: '/catalog/attributes', label: 'Attributes' },
        { path: '/catalog/groups', label: 'Attribute groups' },
        { path: '/catalog/templates', label: 'Category templates' },
        { path: '/catalog/specifications', label: 'Specifications' },
        { path: '/banners', label: 'Homepage banners' },
      ],
    },
    {
      label: 'Sales',
      items: [
        { path: '/orders', label: 'Orders' },
        { path: '/inventory', label: 'Inventory' },
        { path: '/promotions', label: 'Promotions' },
        { path: '/returns', label: 'Returns' },
        { path: '/disputes', label: 'Disputes' },
        { path: '/claims', label: 'Order claims' },
        { path: '/suppliers', label: 'Stores' },
        { path: '/ledger', label: 'Ledger' },
      ],
    },
    {
      label: 'Customers',
      items: [
        { path: '/support', label: 'Support' },
        { path: '/customers', label: 'Customer lookup' },
        { path: '/reviews', label: 'Reviews' },
        { path: '/questions', label: 'Q&A' },
        { path: '/broadcasts', label: 'Broadcasts' },
      ],
    },
  ];
}

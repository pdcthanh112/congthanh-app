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
        { path: '/products', label: 'Sản phẩm' },
        { path: '/categories', label: 'Danh mục' },
        { path: '/brands', label: 'Thương hiệu' },
        { path: '/tags', label: 'Tag' },
        { path: '/catalog/attributes', label: 'Thuộc tính' },
        { path: '/catalog/groups', label: 'Nhóm hiển thị' },
        { path: '/catalog/templates', label: 'Mẫu theo danh mục' },
        { path: '/catalog/specifications', label: 'Thông số tự do' },
        { path: '/banners', label: 'Banner trang chủ' },
      ],
    },
    {
      label: 'Bán hàng',
      items: [
        { path: '/orders', label: 'Đơn hàng' },
        { path: '/inventory', label: 'Tồn kho' },
        { path: '/promotions', label: 'Khuyến mãi' },
        { path: '/returns', label: 'Trả hàng' },
        { path: '/disputes', label: 'Tranh chấp' },
        { path: '/claims', label: 'Khiếu nại đơn' },
        { path: '/suppliers', label: 'Gian hàng' },
        { path: '/ledger', label: 'Sổ cái' },
      ],
    },
    {
      label: 'Khách hàng',
      items: [
        { path: '/support', label: 'Hỗ trợ' },
        { path: '/customers', label: 'Tra cứu khách' },
        { path: '/reviews', label: 'Đánh giá' },
        { path: '/questions', label: 'Hỏi đáp' },
        { path: '/broadcasts', label: 'Thông báo hàng loạt' },
      ],
    },
  ];
}

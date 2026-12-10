import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';
import { ForbiddenComponent } from './core/forbidden.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  {
    path: '',
    canActivate: [adminGuard],
    children: [
      {
        path: 'products',
        title: 'Sản phẩm',
        loadComponent: () => import('./products/products-page.component').then((m) => m.ProductsPageComponent),
      },
      {
        path: 'products/new',
        title: 'Sản phẩm mới',
        loadComponent: () => import('./products/product-form-page.component').then((m) => m.ProductFormPageComponent),
      },
      {
        path: 'products/:id',
        title: 'Sửa sản phẩm',
        loadComponent: () => import('./products/product-form-page.component').then((m) => m.ProductFormPageComponent),
      },
      {
        path: 'categories',
        title: 'Danh mục',
        loadComponent: () => import('./categories/categories-page.component').then((m) => m.CategoriesPageComponent),
      },
      {
        path: 'brands',
        title: 'Thương hiệu',
        loadComponent: () => import('./brands/brands-page.component').then((m) => m.BrandsPageComponent),
      },
      {
        path: 'tags',
        title: 'Tag',
        loadComponent: () => import('./tags/tags-page.component').then((m) => m.TagsPageComponent),
      },
      {
        path: 'catalog',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'attributes' },
          {
            path: 'attributes',
            title: 'Thuộc tính',
            loadComponent: () => import('./catalog/attributes-page.component').then((m) => m.AttributesPageComponent),
          },
          {
            path: 'groups',
            title: 'Nhóm hiển thị',
            loadComponent: () => import('./catalog/groups-page.component').then((m) => m.GroupsPageComponent),
          },
          {
            path: 'templates',
            title: 'Mẫu theo danh mục',
            loadComponent: () => import('./catalog/templates-page.component').then((m) => m.TemplatesPageComponent),
          },
          {
            path: 'specifications',
            title: 'Thông số tự do',
            loadComponent: () =>
              import('./catalog/specifications-page.component').then((m) => m.SpecificationsPageComponent),
          },
        ],
      },
      {
        path: 'inventory',
        title: 'Tồn kho',
        loadComponent: () => import('./inventory/inventory-page.component').then((m) => m.InventoryPageComponent),
      },
      {
        path: 'orders',
        title: 'Đơn hàng',
        loadComponent: () => import('./orders/orders-page.component').then((m) => m.OrdersPageComponent),
      },
      {
        path: 'promotions',
        title: 'Khuyến mãi',
        loadComponent: () => import('./promotions/promotions-page.component').then((m) => m.PromotionsPageComponent),
      },
      {
        path: 'returns',
        title: 'Trả hàng',
        loadComponent: () => import('./returns/returns-page.component').then((m) => m.ReturnsPageComponent),
      },
      {
        path: 'disputes',
        title: 'Tranh chấp thanh toán',
        loadComponent: () => import('./disputes/disputes-page.component').then((m) => m.DisputesPageComponent),
      },
      {
        path: 'claims',
        title: 'Khiếu nại đơn hàng',
        loadComponent: () => import('./claims/claims-page.component').then((m) => m.ClaimsPageComponent),
      },
      {
        path: 'support',
        title: 'Hỗ trợ khách',
        loadComponent: () => import('./support/support-page.component').then((m) => m.SupportPageComponent),
      },
      {
        path: 'customers',
        title: 'Tra cứu khách',
        loadComponent: () => import('./customers/customers-page.component').then((m) => m.CustomersPageComponent),
      },
      {
        path: 'reviews',
        title: 'Đánh giá',
        loadComponent: () => import('./reviews/reviews-page.component').then((m) => m.ReviewsPageComponent),
      },
      {
        path: 'questions',
        title: 'Hỏi đáp sản phẩm',
        loadComponent: () => import('./questions/questions-page.component').then((m) => m.QuestionsPageComponent),
      },
      {
        path: 'broadcasts',
        title: 'Thông báo hàng loạt',
        loadComponent: () => import('./notifications/broadcasts-page.component').then((m) => m.BroadcastsPageComponent),
      },
      {
        path: 'banners',
        title: 'Banner',
        loadComponent: () => import('./banners/banners-page.component').then((m) => m.BannersPageComponent),
      },
      {
        path: 'suppliers',
        title: 'Gian hàng',
        loadComponent: () => import('./suppliers/suppliers-page.component').then((m) => m.SuppliersPageComponent),
      },
      {
        path: 'ledger',
        title: 'Sổ cái',
        loadComponent: () => import('./ledger/ledger-page.component').then((m) => m.LedgerPageComponent),
      },
    ],
  },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', redirectTo: 'products' },
];

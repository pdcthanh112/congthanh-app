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
        title: 'Products',
        loadComponent: () => import('./products/products-page.component').then((m) => m.ProductsPageComponent),
      },
      {
        path: 'products/new',
        title: 'New product',
        loadComponent: () => import('./products/product-form-page.component').then((m) => m.ProductFormPageComponent),
      },
      {
        path: 'products/:id',
        title: 'Edit product',
        loadComponent: () => import('./products/product-form-page.component').then((m) => m.ProductFormPageComponent),
      },
      {
        path: 'categories',
        title: 'Categories',
        loadComponent: () => import('./categories/categories-page.component').then((m) => m.CategoriesPageComponent),
      },
      {
        path: 'brands',
        title: 'Brands',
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
            title: 'Attributes',
            loadComponent: () => import('./catalog/attributes-page.component').then((m) => m.AttributesPageComponent),
          },
          {
            path: 'groups',
            title: 'Attribute groups',
            loadComponent: () => import('./catalog/groups-page.component').then((m) => m.GroupsPageComponent),
          },
          {
            path: 'templates',
            title: 'Category templates',
            loadComponent: () => import('./catalog/templates-page.component').then((m) => m.TemplatesPageComponent),
          },
          {
            path: 'specifications',
            title: 'Specifications',
            loadComponent: () =>
              import('./catalog/specifications-page.component').then((m) => m.SpecificationsPageComponent),
          },
        ],
      },
      {
        path: 'inventory',
        title: 'Inventory',
        loadComponent: () => import('./inventory/inventory-page.component').then((m) => m.InventoryPageComponent),
      },
      {
        path: 'orders',
        title: 'Orders',
        loadComponent: () => import('./orders/orders-page.component').then((m) => m.OrdersPageComponent),
      },
      {
        path: 'promotions',
        title: 'Promotions',
        loadComponent: () => import('./promotions/promotions-page.component').then((m) => m.PromotionsPageComponent),
      },
      {
        path: 'returns',
        title: 'Returns',
        loadComponent: () => import('./returns/returns-page.component').then((m) => m.ReturnsPageComponent),
      },
      {
        path: 'disputes',
        title: 'Payment disputes',
        loadComponent: () => import('./disputes/disputes-page.component').then((m) => m.DisputesPageComponent),
      },
      {
        path: 'claims',
        title: 'Order claims',
        loadComponent: () => import('./claims/claims-page.component').then((m) => m.ClaimsPageComponent),
      },
      {
        path: 'support',
        title: 'Customer support',
        loadComponent: () => import('./support/support-page.component').then((m) => m.SupportPageComponent),
      },
      {
        path: 'customers',
        title: 'Customer lookup',
        loadComponent: () => import('./customers/customers-page.component').then((m) => m.CustomersPageComponent),
      },
      {
        path: 'reviews',
        title: 'Reviews',
        loadComponent: () => import('./reviews/reviews-page.component').then((m) => m.ReviewsPageComponent),
      },
      {
        path: 'questions',
        title: 'Product Q&A',
        loadComponent: () => import('./questions/questions-page.component').then((m) => m.QuestionsPageComponent),
      },
      {
        path: 'broadcasts',
        title: 'Broadcasts',
        loadComponent: () => import('./notifications/broadcasts-page.component').then((m) => m.BroadcastsPageComponent),
      },
      {
        path: 'banners',
        title: 'Banner',
        loadComponent: () => import('./banners/banners-page.component').then((m) => m.BannersPageComponent),
      },
      {
        path: 'suppliers',
        title: 'Stores',
        loadComponent: () => import('./suppliers/suppliers-page.component').then((m) => m.SuppliersPageComponent),
      },
      {
        path: 'ledger',
        title: 'Ledger',
        loadComponent: () => import('./ledger/ledger-page.component').then((m) => m.LedgerPageComponent),
      },
    ],
  },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', redirectTo: 'products' },
];

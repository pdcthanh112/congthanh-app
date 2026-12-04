import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';

interface Brand {
  id: number | null;
  name: string;
  slug: string;
  image: string | null;
  active: boolean;
}

const FIELDS = 'id name slug image active';
const LIST = `query AdminBrands { brands(includeInactive: true) { ${FIELDS} } }`;
const CREATE = `mutation CreateBrand($input: BrandInput!) { createBrand(input: $input) { ${FIELDS} } }`;
const UPDATE = `mutation UpdateBrand($id: Int!, $input: BrandInput!) { updateBrand(id: $id, input: $input) { ${FIELDS} } }`;

/** Thương hiệu: thêm, sửa tên/slug/ảnh, bật/tắt. */
@Component({
  selector: 'app-brands-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="save(newBrand)">
      <label>Tên <input name="newName" [(ngModel)]="newBrand.name" maxlength="255" /></label>
      <label>Slug <input name="newSlug" [(ngModel)]="newBrand.slug" maxlength="255" placeholder="tự sinh" /></label>
      <label class="grow">Logo (URL) <input name="newImage" [(ngModel)]="newBrand.image" maxlength="1024" /></label>
      <button type="submit" [disabled]="!newBrand.name.trim()">Thêm thương hiệu</button>
    </form>
    <table>
      <thead><tr><th>Tên</th><th>Slug</th><th>Logo (URL)</th><th>Bật</th><th></th></tr></thead>
      <tbody>
        @for (b of brands(); track b.id) {
          <tr>
            <td><input [name]="'name-' + b.id" [(ngModel)]="b.name" maxlength="255" /></td>
            <td><input [name]="'slug-' + b.id" [(ngModel)]="b.slug" maxlength="255" /></td>
            <td><input [name]="'image-' + b.id" [(ngModel)]="b.image" maxlength="1024" /></td>
            <td><input type="checkbox" [name]="'active-' + b.id" [(ngModel)]="b.active" /></td>
            <td><button type="button" [disabled]="!b.name.trim()" (click)="save(b)">Lưu</button></td>
          </tr>
        } @empty {
          <tr><td colspan="5">Chưa có thương hiệu</td></tr>
        }
      </tbody>
    </table>
  `,
})
export class BrandsPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly brands = signal<Brand[]>([]);
  newBrand: Brand = emptyBrand();

  ngOnInit(): void {
    this.load();
  }

  save(b: Brand): void {
    const input = { name: b.name.trim(), slug: b.slug.trim() || null, image: b.image?.trim() || null, active: b.active };
    const request = b.id === null ? this.gql.request(CREATE, { input }) : this.gql.request(UPDATE, { id: b.id, input });
    request.subscribe(
      feedback(this.notices, 'Đã lưu thương hiệu', () => {
        if (b.id === null) this.newBrand = emptyBrand();
        this.load();
      })
    );
  }

  private load(): void {
    this.gql
      .request<{ brands: Brand[] }>(LIST)
      .subscribe(loaded(this.notices, (r) => this.brands.set(r.brands.map((b) => ({ ...b })))));
  }
}

function emptyBrand(): Brand {
  return { id: null, name: '', slug: '', image: '', active: true };
}

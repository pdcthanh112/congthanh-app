import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClaimsPageComponent } from './claims-page.component';

const OPEN_CLAIM = {
  id: '101',
  orderId: '9001',
  type: 'DAMAGED',
  description: 'hộp bị móp, máy không lên nguồn',
  status: 'OPEN',
  resolutionNote: null,
  createdAt: '2026-12-09T03:00:00Z',
  updatedAt: '2026-12-09T03:00:00Z',
};

describe('ClaimsPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ClaimsPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('tải hàng chờ OPEN khi mở trang', () => {
    const fixture = TestBed.createComponent(ClaimsPageComponent);
    fixture.detectChanges();

    const req = http.expectOne((r) => r.url === '/api/ecommerce/disputes/claims');
    expect(req.request.params.get('status')).toBe('OPEN');
    req.flush([OPEN_CLAIM]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Hàng bị hỏng');
  });

  it('giải quyết gửi ghi chú đã cắt khoảng trắng rồi tải lại', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const fixture = TestBed.createComponent(ClaimsPageComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/ecommerce/disputes/claims').flush([OPEN_CLAIM]);
    const page = fixture.componentInstance;
    page.notes['101'] = '  đã gửi máy thay thế  ';

    page.close(page.claims()[0], 'resolve');

    const post = http.expectOne('/api/ecommerce/disputes/claims/101/resolve');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ note: 'đã gửi máy thay thế' });
    post.flush({ ...OPEN_CLAIM, status: 'RESOLVED' });
    http.expectOne((r) => r.url === '/api/ecommerce/disputes/claims').flush([]);
  });
});

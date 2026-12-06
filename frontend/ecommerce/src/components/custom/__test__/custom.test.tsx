import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BadgeCustom from '../BadgeCustom';
import ButtonCustom from '../ButtonCustom';
import InputCustom from '../InputCustom';
import PaginationCustom, { pageRange } from '../PaginationCustom';
import SelectCustom from '../SelectCustom';
import TextareaCustom from '../TextareaCustom';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, ...props }: { href: string } & React.ComponentProps<'a'>) => <a href={href} {...props} />,
}));

describe('ButtonCustom', () => {
  it('mặc định là type="button" để không submit form', () => {
    render(<ButtonCustom>OK</ButtonCustom>);
    expect(screen.getByRole('button', { name: 'OK' })).toHaveAttribute('type', 'button');
  });

  it('loading khoá nút và báo aria-busy', () => {
    const onClick = vi.fn();
    render(
      <ButtonCustom loading onClick={onClick}>
        Save
      </ButtonCustom>
    );
    const button = screen.getByRole('button', { name: 'Save' });

    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('ô nhập custom', () => {
  it('InputCustom gắn nhãn và trỏ aria-describedby tới lỗi', () => {
    render(<InputCustom label="Email" error="Invalid email" />);
    const input = screen.getByLabelText('Email');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Invalid email');
  });

  it('TextareaCustom hiện bộ đếm ký tự', () => {
    render(<TextareaCustom label="Note" maxLength={10} showCount value="abc" onChange={() => undefined} />);
    expect(screen.getByText('3/10')).toBeInTheDocument();
  });

  it('SelectCustom trả giá trị đã chọn qua onValueChange', () => {
    const onValueChange = vi.fn();
    render(
      <SelectCustom
        label="Sort"
        options={[
          { value: 'A', label: 'Alpha' },
          { value: 'B', label: 'Beta' },
        ]}
        onValueChange={onValueChange}
      />
    );

    fireEvent.change(screen.getByLabelText('Sort'), { target: { value: 'B' } });

    expect(onValueChange).toHaveBeenCalledWith('B');
  });
});

describe('pageRange', () => {
  it('rút gọn bằng dấu …', () => {
    expect(pageRange(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10]);
    expect(pageRange(1, 3)).toEqual([1, 2, 3]);
  });
});

describe('PaginationCustom', () => {
  it('ẩn khi chỉ có một trang', () => {
    const { container } = render(<PaginationCustom page={1} totalPage={1} onChange={() => undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('chế độ nút: bấm trang gọi onChange, trang hiện tại có aria-current', () => {
    const onChange = vi.fn();
    render(<PaginationCustom page={2} totalPage={5} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: '3' }));

    expect(onChange).toHaveBeenCalledWith(3);
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'previous_page' })).toBeEnabled();
  });

  it('chế độ link: dùng getHref, nút lùi ở trang đầu bị vô hiệu', () => {
    render(<PaginationCustom page={1} totalPage={3} getHref={(p) => `/product?page=${p}`} />);

    expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('href', '/product?page=2');
    expect(screen.queryByRole('link', { name: 'previous_page' })).toBeNull();
  });
});

describe('BadgeCustom', () => {
  it('đổi màu theo tone', () => {
    render(<BadgeCustom tone="danger">Cancelled</BadgeCustom>);
    expect(screen.getByText('Cancelled').className).toContain('bg-red-100');
  });
});

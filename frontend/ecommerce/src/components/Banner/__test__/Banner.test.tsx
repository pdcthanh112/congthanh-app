import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Banner from '..';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/i18n/routing', () => ({
  Link: ({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} data-internal="true" {...props} />,
}));

const banner = (id: string, linkUrl: string | null) => ({ id, title: `Banner ${id}`, imageUrl: `https://cdn.example.com/${id}.webp`, linkUrl });

describe('Banner', () => {
  it('không render gì khi chưa có banner', () => {
    const { container } = render(<Banner banners={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('link trong app dùng Link, link ngoài dùng thẻ a có rel noopener', () => {
    render(<Banner banners={[banner('1', '/category/sale'), banner('2', 'https://partner.example.com'), banner('3', null)]} />);
    expect(screen.getByLabelText('Banner 1')).toHaveAttribute('data-internal', 'true');
    expect(screen.getByLabelText('Banner 2')).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByAltText('Banner 3').closest('a')).toBeNull();
  });

  it('nút tạm dừng chuyển sang tiếp tục trình chiếu khi bấm', () => {
    render(<Banner banners={[banner('1', null), banner('2', null)]} />);
    fireEvent.click(screen.getByRole('button', { name: 'pause_slideshow' }));
    expect(screen.getByRole('button', { name: 'play_slideshow' })).toBeInTheDocument();
  });

  it('một banner thì không hiện nút chuyển slide', () => {
    render(<Banner banners={[banner('1', null)]} />);
    expect(screen.queryByRole('button', { name: 'go_to_slide' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'pause_slideshow' })).toBeNull();
  });
});

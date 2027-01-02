import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ImageCustom from '../ImageCustom';

const logo = () => ({ src: '/logo.png', width: 140, height: 60 });

describe('ImageCustom', () => {
  it('không nhấp nháy lại khi server render lại với object ảnh mới cùng đường dẫn', async () => {
    const { rerender } = render(<ImageCustom src={logo()} alt="logo" />);
    const image = screen.getByRole('img', { name: 'logo' });
    expect(image.className).toContain('animate-pulse');

    // next/image gọi onLoad bất đồng bộ, sau khi ảnh giải mã xong.
    fireEvent.load(image);
    await waitFor(() => expect(image.className).not.toContain('animate-pulse'));

    rerender(<ImageCustom src={logo()} alt="logo" />);
    expect(image.className).not.toContain('animate-pulse');
  });

  it('vẫn hiện trạng thái đang tải khi đổi sang ảnh khác', async () => {
    const { rerender } = render(<ImageCustom src={logo()} alt="logo" />);
    const image = screen.getByRole('img', { name: 'logo' });
    fireEvent.load(image);
    await waitFor(() => expect(image.className).not.toContain('animate-pulse'));

    rerender(<ImageCustom src={{ ...logo(), src: '/other.png' }} alt="logo" />);
    expect(screen.getByRole('img', { name: 'logo' }).className).toContain('animate-pulse');
  });
});

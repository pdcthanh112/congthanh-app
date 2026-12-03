import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import StarInput from '../StarInput';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { count: number }) => `${key}:${values?.count}`,
}));

describe('StarInput', () => {
  it('mỗi sao là một radio có nhãn và đánh dấu giá trị đang chọn', () => {
    render(<StarInput value={3} onChange={() => undefined} />);

    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: 'star_label:3' })).toBeChecked();
  });

  it('chọn sao gọi onChange với số sao', () => {
    const onChange = vi.fn();
    render(<StarInput value={0} onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'star_label:5' }));

    expect(onChange).toHaveBeenCalledWith(5);
  });
});

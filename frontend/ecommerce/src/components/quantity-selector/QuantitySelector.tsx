'use client';

import { useState } from 'react';
import { MinusIcon, PlusIcon } from '@/assets/icons';

type PropsType = {
  initialValue: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
};

const QuantitySelector = ({ initialValue, min = 1, max = 99, onChange }: PropsType) => {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const [quantity, setQuantity] = useState<number>(clamp(Number(initialValue) || min));
  // Chuỗi đang gõ: cho phép xoá trắng/gõ dở, chỉ chốt giá trị hợp lệ; giá trị dưới min hoặc rỗng được sửa khi blur.
  const [draft, setDraft] = useState<string>(String(quantity));

  // initialValue từ cha đổi thì đồng bộ lại ngay khi render (không dùng effect để tránh render hai lần).
  const [prevInitial, setPrevInitial] = useState(initialValue);
  if (prevInitial !== initialValue) {
    setPrevInitial(initialValue);
    setQuantity(initialValue);
    setDraft(String(initialValue));
  }

  const commit = (value: number) => {
    setQuantity(value);
    setDraft(String(value));
    if (value !== quantity) onChange(value);
  };

  const handleDecrease = () => quantity > min && commit(quantity - 1);
  const handleIncrease = () => quantity < max && commit(quantity + 1);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const value = Number(raw);
    if (raw === '' || !Number.isInteger(value)) return setDraft(raw);
    if (value > max) return commit(max);
    if (value < min) return setDraft(raw);
    commit(value);
  };

  const handleInputBlur = () => {
    const value = Number(draft);
    commit(draft === '' || !Number.isFinite(value) ? min : clamp(Math.trunc(value)));
  };

  return (
    <div className={'flex items-center'}>
      <button
        type="button"
        className="p-2 bg-muted flex h-8 w-8 items-center justify-center rounded-s-sm border border-border text-muted-foreground cursor-pointer"
        onClick={handleDecrease}
        disabled={quantity <= min}
        aria-label="Decrease quantity"
        aria-controls="quantity-input"
      >
        <MinusIcon />
      </button>
      <input
        type="number"
        id="quantity-input"
        inputMode="numeric"
        value={draft}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        min={min}
        max={max}
        className="w-16 h-10 text-center border-0 focus:outline-none text-foreground font-medium"
        aria-label="Số lượng"
      />
      <button
        type="button"
        className="p-2 bg-muted flex h-8 w-8 items-center justify-center rounded-e-sm border border-border text-muted-foreground cursor-pointer"
        onClick={handleIncrease}
        disabled={quantity >= max}
        aria-label="Increase quantity"
        aria-controls="quantity-input"
      >
        <PlusIcon />
      </button>
    </div>
  );
};

export default QuantitySelector;

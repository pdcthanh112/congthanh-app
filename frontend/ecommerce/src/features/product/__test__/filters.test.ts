import { describe, expect, it } from 'vitest';
import { filterToQuery, parseProductFilter } from '../filters';

describe('bộ lọc sản phẩm trên URL', () => {
  it('đọc thương hiệu, sắp xếp và currency từ query', () => {
    const filter = parseProductFilter({ brand: '3,7', sort: 'PRICE_ASC', startPrice: '10', currency: 'USD' });

    expect(filter).toMatchObject({ brand: ['3', '7'], sort: 'PRICE_ASC', startPrice: 10, currency: 'USD' });
  });

  it('bỏ giá trị sắp xếp và currency không hợp lệ', () => {
    const filter = parseProductFilter({ sort: 'CHEAPEST', currency: 'usd' });

    expect(filter.sort).toBeUndefined();
    expect(filter.currency).toBeUndefined();
  });

  it('chỉ ghi currency lên URL khi có khoảng giá', () => {
    expect(filterToQuery({ currency: 'EUR' })).toEqual({});
    expect(filterToQuery({ endPrice: 50, currency: 'EUR' })).toEqual({ endPrice: '50', currency: 'EUR' });
  });

  it('đọc lại đúng những gì đã ghi', () => {
    const filter = { keyword: 'áo', brand: ['1'], rating: 4, sort: 'NEWEST' as const };

    expect(parseProductFilter(filterToQuery(filter))).toMatchObject(filter);
  });

  it('đọc và ghi facet thuộc tính, trục variant với tiền tố attr./opt.', () => {
    const filter = parseProductFilter({ 'attr.material': 'cotton,linen', 'opt.Color': 'Red', 'attr.': 'x' });

    expect(filter.attributes).toEqual({ material: ['cotton', 'linen'] });
    expect(filter.options).toEqual({ Color: ['Red'] });
    expect(filterToQuery(filter)).toEqual({ 'attr.material': 'cotton,linen', 'opt.Color': 'Red' });
  });

  it('bỏ nhóm facet rỗng khi ghi lên URL', () => {
    expect(filterToQuery({ options: { Size: [] } })).toEqual({});
  });
});

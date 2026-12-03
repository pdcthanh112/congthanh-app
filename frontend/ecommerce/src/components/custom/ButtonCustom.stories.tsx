import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ShoppingCart } from 'lucide-react';
import ButtonCustom from './ButtonCustom';

const meta: Meta<typeof ButtonCustom> = {
  title: 'Custom/ButtonCustom',
  component: ButtonCustom,
  args: { children: 'Add to cart' },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'],
    },
    size: { control: 'select', options: ['default', 'sm', 'lg', 'icon'] },
  },
};
export default meta;
type Story = StoryObj<typeof ButtonCustom>;

export const Default: Story = {};
export const WithIcon: Story = { args: { icon: <ShoppingCart aria-hidden /> } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Loading: Story = { args: { loading: true } };

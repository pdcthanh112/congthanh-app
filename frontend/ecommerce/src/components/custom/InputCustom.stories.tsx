import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import InputCustom from './InputCustom';
import SelectCustom from './SelectCustom';
import TextareaCustom from './TextareaCustom';

const meta: Meta<typeof InputCustom> = {
  title: 'Custom/Form fields',
  component: InputCustom,
  args: { label: 'Full name', placeholder: 'Nguyen Van A' },
};
export default meta;
type Story = StoryObj<typeof InputCustom>;

export const Input: Story = { args: { hint: 'As shown on your ID', required: true } };
export const InputWithError: Story = { args: { error: 'This field is required' } };
export const Textarea: Story = {
  render: () => <TextareaCustom label="Your review" maxLength={200} showCount defaultValue="Great product" />,
};
export const Select: Story = {
  render: () => (
    <SelectCustom
      label="Sort by"
      placeholder="Default"
      options={[
        { value: 'NEWEST', label: 'Newest' },
        { value: 'PRICE_ASC', label: 'Price: low to high' },
      ]}
    />
  ),
};

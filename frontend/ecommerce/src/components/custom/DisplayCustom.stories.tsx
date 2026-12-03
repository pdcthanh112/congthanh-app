import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import BadgeCustom from './BadgeCustom';
import ButtonCustom from './ButtonCustom';
import CardCustom from './CardCustom';
import DialogCustom from './DialogCustom';
import ImageCustom from './ImageCustom';

const meta: Meta = { title: 'Custom/Display' };
export default meta;

export const Badges: StoryObj = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(['neutral', 'info', 'success', 'warning', 'danger', 'accent'] as const).map((tone) => (
        <BadgeCustom key={tone} tone={tone}>
          {tone}
        </BadgeCustom>
      ))}
    </div>
  ),
};

export const Card: StoryObj = {
  render: () => (
    <CardCustom
      title="Reward points"
      description="Earn points on every order"
      action={<ButtonCustom size="sm">History</ButtonCustom>}
      className="max-w-md"
    >
      1,250 points
    </CardCustom>
  ),
};

export const Dialog: StoryObj = {
  render: () => (
    <DialogCustom
      title="Delete this review?"
      description="This cannot be undone."
      trigger={<ButtonCustom variant="outline">Open dialog</ButtonCustom>}
      confirmVariant="destructive"
      onConfirm={() => undefined}
    />
  ),
};

export const ImageWithFallback: StoryObj = {
  render: () => (
    <div className="flex gap-4">
      <ImageCustom src={null} alt="Missing image" width={96} height={96} />
    </div>
  ),
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import PaginationCustom from './PaginationCustom';

const meta: Meta<typeof PaginationCustom> = { title: 'Custom/PaginationCustom', component: PaginationCustom };
export default meta;
type Story = StoryObj<typeof PaginationCustom>;

function Controlled({ totalPage }: { totalPage: number }) {
  const [page, setPage] = useState(5);
  return <PaginationCustom page={page} totalPage={totalPage} onChange={setPage} />;
}

export const ClientState: Story = { render: () => <Controlled totalPage={20} /> };
export const FewPages: Story = { render: () => <Controlled totalPage={5} /> };

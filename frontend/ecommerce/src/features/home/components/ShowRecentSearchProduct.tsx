'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { PaginationCustom } from '@/components/custom';
import ShowListProduct from '@/features/product/components/ShowListProduct';
import { homeProductsQuery } from '@/features/home/queries';

const ShowRecentSearchProduct = () => {
  const [page, setPage] = useState(1);
  const { data, isPending } = useQuery({ ...homeProductsQuery(page), placeholderData: keepPreviousData });

  return (
    <React.Fragment>
      <ShowListProduct listProduct={data?.responseList} loading={isPending} />
      <PaginationCustom
        className="justify-end"
        page={page}
        totalPage={data?.paginationInfo.totalPage ?? 0}
        onChange={setPage}
      />
    </React.Fragment>
  );
};

export default ShowRecentSearchProduct;

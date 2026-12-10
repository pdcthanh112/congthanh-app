import { gql } from '@/graphql/client';
import { CheckoutMutation, CheckoutProgressQuery, OpenCheckoutMutation, PlaceCheckoutMutation, UpdateCheckoutMutation } from '@/graphql/documents';
import type { CheckoutInput, ID, OpenCheckoutInput, PlaceCheckoutInput, UpdateCheckoutInput } from '@/graphql/types';

export const checkout = async (input: CheckoutInput) => (await gql(CheckoutMutation, { input })).checkout;

export const getCheckoutProgress = async (orderCode: string) => (await gql(CheckoutProgressQuery, { orderCode })).checkoutProgress;

export const openCheckout = async (input: OpenCheckoutInput) => (await gql(OpenCheckoutMutation, { input })).openCheckout;

export const updateCheckout = async (id: ID, input: UpdateCheckoutInput) => (await gql(UpdateCheckoutMutation, { id, input })).updateCheckout;

export const placeCheckout = async (id: ID, input: PlaceCheckoutInput) => (await gql(PlaceCheckoutMutation, { id, input })).placeCheckout;

'use client';

import { contactSeller, contactSupport, getConversation, getMessages, getMyConversations, getUnreadMessageCount, markConversationRead, sendMessage } from '@/api/messageApi';
import { MESSAGE_LIST_POLL_MS, MESSAGE_PAGE_SIZE, MESSAGE_THREAD_POLL_MS } from '@/utils/constants/limits';
import { MESSAGE_KEY } from '@/utils/constants/queryKey';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';

export const useMyConversations = () => {
  const { status } = useSession();
  return useQuery({
    queryKey: [MESSAGE_KEY, 'conversations'],
    queryFn: () => getMyConversations(),
    enabled: status === 'authenticated',
    refetchInterval: MESSAGE_LIST_POLL_MS,
  });
};

export const useUnreadMessageCount = () => {
  const { status } = useSession();
  return useQuery({
    queryKey: [MESSAGE_KEY, 'unread'],
    queryFn: getUnreadMessageCount,
    enabled: status === 'authenticated',
    refetchInterval: MESSAGE_LIST_POLL_MS,
  });
};

export const useConversation = (id: string) => useQuery({ queryKey: [MESSAGE_KEY, 'conversation', id], queryFn: () => getConversation(id) });

export const useMessages = (conversationId: string) =>
  useInfiniteQuery({
    queryKey: [MESSAGE_KEY, 'thread', conversationId],
    queryFn: ({ pageParam }) => getMessages(conversationId, pageParam, MESSAGE_PAGE_SIZE),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => (last.length < MESSAGE_PAGE_SIZE ? undefined : last[last.length - 1].seq),
    refetchInterval: MESSAGE_THREAD_POLL_MS,
  });

const useInvalidateMessages = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [MESSAGE_KEY] });
};

export const useSendMessage = (conversationId: string) => {
  const invalidate = useInvalidateMessages();
  return useMutation({ mutationFn: (body: string) => sendMessage(conversationId, body), onSuccess: invalidate });
};

export const useMarkConversationRead = () => {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: ({ conversationId, seq }: { conversationId: string; seq: number }) => markConversationRead(conversationId, seq),
    onSuccess: invalidate,
  });
};

export const useContactSeller = () => {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: ({ productId, body }: { productId: string; body: string }) => contactSeller(productId, body),
    onSuccess: invalidate,
  });
};

export const useContactSupport = () => {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: ({ body, orderId }: { body: string; orderId?: string | null }) => contactSupport(body, orderId),
    onSuccess: invalidate,
  });
};

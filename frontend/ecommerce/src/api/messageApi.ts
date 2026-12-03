import { gql } from '@/graphql/client';
import {
  ContactSellerMutation,
  ContactSupportMutation,
  ConversationQuery,
  MarkConversationReadMutation,
  MessagesQuery,
  MyConversationsQuery,
  SendMessageMutation,
  UnreadMessageCountQuery,
} from '@/graphql/documents';
import type { ChatMessage, Conversation, ConversationPage, StartConversationResult } from '@/graphql/types';

const newClientMessageId = () => crypto.randomUUID();

export const getMyConversations = async (
  page = 1,
  size = 30
): Promise<{ conversations: ConversationPage; unread: number }> => {
  const { myConversations, unreadMessageCount } = await gql(MyConversationsQuery, { page, size });
  return { conversations: myConversations, unread: unreadMessageCount };
};

export const getUnreadMessageCount = async (): Promise<number> =>
  (await gql(UnreadMessageCountQuery)).unreadMessageCount;

export const getConversation = async (id: string): Promise<Conversation> =>
  (await gql(ConversationQuery, { id })).conversation;

export const getMessages = async (
  conversationId: string,
  beforeSeq?: number | null,
  limit = 30
): Promise<ChatMessage[]> =>
  (await gql(MessagesQuery, { conversationId, beforeSeq: beforeSeq ?? null, limit })).messages;

export const sendMessage = async (conversationId: string, body: string): Promise<ChatMessage> =>
  (await gql(SendMessageMutation, { conversationId, message: { body, clientMessageId: newClientMessageId() } }))
    .sendMessage;

export const markConversationRead = async (conversationId: string, seq: number): Promise<boolean> =>
  (await gql(MarkConversationReadMutation, { conversationId, seq })).markConversationRead;

export const contactSeller = async (productId: string, body: string): Promise<StartConversationResult> =>
  (await gql(ContactSellerMutation, { productId, message: { body, clientMessageId: newClientMessageId() } }))
    .contactSeller;

export const contactSupport = async (body: string, orderId?: string | null): Promise<StartConversationResult> =>
  (
    await gql(ContactSupportMutation, {
      orderId: orderId ?? null,
      message: { body, clientMessageId: newClientMessageId() },
    })
  ).contactSupport;

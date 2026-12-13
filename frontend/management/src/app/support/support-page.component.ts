import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';

interface Conversation {
  id: string;
  kind: 'SELLER' | 'SUPPORT';
  customerId: string;
  orderId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  lastSeq: number;
  unread: number;
  product: { id: string; name: string } | null;
}

interface ChatMessage {
  id: string;
  seq: number;
  senderId: string;
  body: string;
  attachments: string[];
  createdAt: string;
}

/** Số hội thoại mỗi trang và số tin mỗi lần tải. */
const PAGE_SIZE = 20;
const MESSAGE_LIMIT = 50;
const CONVERSATIONS = `query SupportConversations($page: Int!, $size: Int!) {
  myConversations(page: $page, size: $size) {
    total items { id kind customerId orderId lastMessageAt lastMessagePreview lastSeq unread product { id name } }
  } }`;
const MESSAGES = `query ConversationMessages($conversationId: ID!, $limit: Int!, $beforeSeq: Int) {
  messages(conversationId: $conversationId, limit: $limit, beforeSeq: $beforeSeq) { id seq senderId body attachments createdAt } }`;
const SEND = `mutation SendMessage($conversationId: ID!, $message: MessageInput!) { sendMessage(conversationId: $conversationId, message: $message) { id } }`;
const MARK_READ = `mutation MarkConversationRead($conversationId: ID!, $seq: Int!) { markConversationRead(conversationId: $conversationId, seq: $seq) }`;

/** Hàng chờ hỗ trợ khách: danh sách hội thoại, đọc tin, trả lời, đánh dấu đã đọc. */
@Component({
  selector: 'app-support-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="grid">
      <div>
        <div class="row card">
          <strong class="grow">Conversations ({{ total() }})</strong>
          <button type="button" class="secondary" (click)="loadConversations()">Refresh</button>
        </div>
        <ul class="list">
          @for (c of conversations(); track c.id) {
            <li class="card" [class.active]="c.id === selected()?.id" (click)="open(c)" (keyup.enter)="open(c)" tabindex="0">
              <div class="row">
                <strong class="grow">{{ c.kind === 'SUPPORT' ? 'Support' : 'Seller' }} · <span class="mono">{{ c.customerId }}</span></strong>
                @if (c.unread) {
                  <span class="error">{{ c.unread }} new</span>
                }
              </div>
              <div class="hint">{{ c.lastMessagePreview }}</div>
              <div class="hint">{{ dt(c.lastMessageAt) }}{{ c.product ? ' · ' + c.product.name : '' }}</div>
            </li>
          } @empty {
            <li class="card">No conversations</li>
          }
        </ul>
        <div class="row">
          <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; loadConversations()">Previous</button>
          <span>Page {{ page }}</span>
          <button type="button" class="secondary" [disabled]="page * pageSize >= total()" (click)="page = page + 1; loadConversations()">Next</button>
        </div>
      </div>

      <div>
        @if (selected(); as c) {
          <div class="card">
            <p class="hint">
              Customer <span class="mono">{{ c.customerId }}</span>
              @if (c.orderId) {
                · order <span class="mono">#{{ c.orderId }}</span>
              }
            </p>
            @if (hasOlder()) {
              <button type="button" class="secondary" (click)="loadOlder(c)">Load older messages</button>
            }
            @for (m of messages(); track m.id) {
              <div class="card" [class.mine]="m.senderId !== c.customerId">
                <div class="hint">{{ m.senderId === c.customerId ? 'Customer' : 'Staff' }} · {{ dt(m.createdAt) }}</div>
                <div>{{ m.body }}</div>
                @for (url of m.attachments; track url) {
                  <a [href]="url" target="_blank" rel="noopener noreferrer">Attachment</a>
                }
              </div>
            }
            <form class="row" (ngSubmit)="send(c)">
              <textarea class="grow" name="reply" rows="2" [(ngModel)]="reply" maxlength="4000"></textarea>
              <button type="submit" [disabled]="!reply.trim()">Send</button>
            </form>
          </div>
        } @else {
          <p class="card hint">Select a conversation to view.</p>
        }
      </div>
    </div>
  `,
  styles: [
    `
      li.active {
        border-color: #f59e0b;
      }
      li {
        cursor: pointer;
      }
      .mine {
        background: #fef3c7;
      }
    `,
  ],
})
export class SupportPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly pageSize = PAGE_SIZE;
  readonly conversations = signal<Conversation[]>([]);
  readonly total = signal(0);
  readonly selected = signal<Conversation | null>(null);
  /** Tin cũ trước, mới sau (server trả mới nhất trước nên đảo lại). */
  readonly messages = signal<ChatMessage[]>([]);
  readonly hasOlder = signal(false);
  page = 1;
  reply = '';

  ngOnInit(): void {
    this.loadConversations();
  }

  loadConversations(): void {
    this.gql.request<{ myConversations: { total: number; items: Conversation[] } }>(CONVERSATIONS, { page: this.page, size: PAGE_SIZE }).subscribe(
      loaded(this.notices, (r) => {
        this.conversations.set(r.myConversations.items);
        this.total.set(r.myConversations.total);
      })
    );
  }

  open(c: Conversation): void {
    this.selected.set(c);
    this.messages.set([]);
    this.fetchMessages(c, null);
  }

  loadOlder(c: Conversation): void {
    this.fetchMessages(c, this.messages()[0]?.seq ?? null);
  }

  send(c: Conversation): void {
    const message = { body: this.reply.trim(), clientMessageId: crypto.randomUUID() };
    this.gql.request(SEND, { conversationId: c.id, message }).subscribe(
      feedback(this.notices, 'Sent', () => {
        this.reply = '';
        this.open(c);
      })
    );
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }

  private fetchMessages(c: Conversation, beforeSeq: number | null): void {
    this.gql.request<{ messages: ChatMessage[] }>(MESSAGES, { conversationId: c.id, limit: MESSAGE_LIMIT, beforeSeq }).subscribe(
      loaded(this.notices, (r) => {
        const older = [...r.messages].reverse();
        this.messages.set(beforeSeq === null ? older : [...older, ...this.messages()]);
        this.hasOlder.set(r.messages.length === MESSAGE_LIMIT);
        if (beforeSeq === null) this.markRead(c);
      })
    );
  }

  private markRead(c: Conversation): void {
    const last = this.messages().at(-1);
    if (!last || c.unread === 0) return;
    this.gql.request(MARK_READ, { conversationId: c.id, seq: last.seq }).subscribe(
      loaded(this.notices, () => this.conversations.set(this.conversations().map((x) => (x.id === c.id ? { ...x, unread: 0 } : x))))
    );
  }
}

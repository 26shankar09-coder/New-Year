export interface CollectionRecord {
  id: string;
  recipientName: string;
  publicSlug: string;
  createdAt: string;
  unlockAt: string;
}

export interface MessageRecord {
  id: string;
  collectionId: string;
  senderName: string;
  isAnonymous: boolean;
  messageTitle: string | null;
  messageContent: string;
  wordCount: number;
  createdAt: string;
}

export interface CreateCollectionInput {
  recipientName: string;
  publicSlug: string;
  ownerTokenHash: string;
  unlockAt: string;
}

export interface CreateMessageInput {
  collectionId: string;
  senderName: string;
  isAnonymous: boolean;
  messageTitle: string | null;
  messageContent: string;
  wordCount: number;
  submissionFingerprint: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlugCollisionError extends Error {
  constructor() {
    super("Public slug already exists.");
    this.name = "SlugCollisionError";
  }
}

export class DuplicateMessageError extends Error {
  constructor() {
    super("This exact message has already been submitted to this time capsule.");
    this.name = "DuplicateMessageError";
  }
}

export interface CapsuleRepository {
  readonly backendName: "supabase" | "sqlite";

  createCollection(input: CreateCollectionInput): Promise<CollectionRecord>;
  getCollectionBySlug(slug: string): Promise<CollectionRecord | null>;
  getCollectionByOwnerTokenHash(tokenHash: string): Promise<CollectionRecord | null>;
  deleteCollectionByOwnerTokenHash(tokenHash: string): Promise<boolean>;

  createMessage(input: CreateMessageInput): Promise<{ id: string; createdAt: string }>;
  getMessageCount(collectionId: string): Promise<number>;
  getMessagesByCollectionId(collectionId: string): Promise<MessageRecord[]>;

  consumeRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
    nowMs: number
  ): Promise<RateLimitResult>;
}

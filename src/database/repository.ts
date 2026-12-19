import { academicDb, type ConversationRecord, type DocumentRecord, type SavedReferenceRecord } from "./db";

export type {
  ConversationMessage,
  ConversationRecord,
  DocumentRecord,
  SavedReferenceRecord,
} from "./db";

export async function getAllConversations(): Promise<ConversationRecord[]> {
  return academicDb.conversations.orderBy("updatedAt").reverse().toArray();
}

export async function getConversation(id: string): Promise<ConversationRecord | undefined> {
  return academicDb.conversations.get(id);
}

export async function saveConversation(record: ConversationRecord): Promise<void> {
  await academicDb.conversations.put(record);
}

export async function getAllDocuments(): Promise<DocumentRecord[]> {
  return academicDb.documents.orderBy("createdAt").reverse().toArray();
}

export async function saveDocument(record: DocumentRecord): Promise<void> {
  await academicDb.documents.put(record);
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  await academicDb.documents.delete(id);
}

export async function getAllReferences(): Promise<SavedReferenceRecord[]> {
  return academicDb.references.orderBy("addedAt").reverse().toArray();
}

export async function saveReference(record: SavedReferenceRecord): Promise<void> {
  await academicDb.references.put(record);
}

export async function deleteReference(id: string): Promise<void> {
  await academicDb.references.delete(id);
}

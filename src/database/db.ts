import Dexie, { type Table } from "dexie";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface ConversationRecord {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface DocumentRecord {
  id: string;
  name: string;
  type: "PDF" | "DOCX";
  size: number;
  text: string;
  createdAt: number;
}

export interface SavedReferenceRecord {
  id: string;
  doi: string;
  title: string;
  authors: { given?: string; family?: string }[];
  year?: number;
  journal?: string;
  volume?: string;
  issue?: string;
  page?: string;
  publisher?: string;
  url?: string;
  addedAt: number;
}

class AcademicDatabase extends Dexie {
  conversations!: Table<ConversationRecord, string>;
  documents!: Table<DocumentRecord, string>;
  references!: Table<SavedReferenceRecord, string>;

  constructor() {
    super("academic-ai-assistant");
    this.version(1).stores({
      conversations: "id, updatedAt",
      documents: "id, createdAt, name",
    });
    this.version(2).stores({
      conversations: "id, updatedAt",
      documents: "id, createdAt, name",
      references: "id, doi, title, addedAt",
    });
  }
}

export const academicDb = new AcademicDatabase();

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

class AcademicDatabase extends Dexie {
  conversations!: Table<ConversationRecord, string>;
  documents!: Table<DocumentRecord, string>;

  constructor() {
    super("academic-ai-assistant");
    this.version(1).stores({
      conversations: "id, updatedAt",
      documents: "id, createdAt, name",
    });
  }
}

export const academicDb = new AcademicDatabase();

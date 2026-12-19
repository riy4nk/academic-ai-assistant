import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
} from "docx";

function cleanInlineMarkdown(value: string): string {
  return value
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*\[[^\]]+\]:\s+\S+\s*$/, "");
}

function toParagraphs(markdown: string): Paragraph[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const paragraphs: Paragraph[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      paragraphs.push(new Paragraph({ text: "" }));
      continue;
    }

    if (line.startsWith("### ")) {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line.slice(4)), heading: HeadingLevel.HEADING_3 }));
    } else if (line.startsWith("## ")) {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line.slice(3)), heading: HeadingLevel.HEADING_2 }));
    } else if (line.startsWith("# ")) {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line.slice(2)), heading: HeadingLevel.HEADING_1 }));
    } else if (/^[-*]\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line.replace(/^[-*]\s+/, "")), bullet: { level: 0 } }));
    } else if (/^\d+[.)]\s+/.test(line)) {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line.replace(/^\d+[.)]\s+/, "")), bullet: { level: 0 } }));
    } else {
      paragraphs.push(new Paragraph({ text: cleanInlineMarkdown(line) }));
    }
  }

  return paragraphs;
}

export async function exportTextToDocx(text: string, title: string): Promise<void> {
  const document = new Document({
    creator: "Academic AI Assistant",
    title,
    description: "Draf akademik yang diekspor dari Academic AI Assistant.",
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
          ...toParagraphs(text),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = "draf-academic-ai-assistant.docx";
  anchor.click();
  URL.revokeObjectURL(url);
}

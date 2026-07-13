import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\[[^\]]+\]\(https:\/\/[^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/);
    if (link) return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer" className="text-orange-600 underline">{link[1]}</a>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function MarkdownContent({ source }: { source: string | null }) {
  if (!source) return null;
  const blocks: ReactNode[] = []; let list: string[] = [];
  const flushList = () => { if (list.length) { blocks.push(<ul key={`list-${blocks.length}`} className="list-disc pl-6 space-y-1">{list.map((item, index) => <li key={index}>{inline(item)}</li>)}</ul>); list = []; } };
  source.split(/\r?\n/).forEach((line) => {
    if (line.startsWith("- ")) { list.push(line.slice(2)); return; }
    flushList();
    if (!line.trim()) return;
    if (line.startsWith("### ")) blocks.push(<h3 key={blocks.length} className="text-lg font-bold mt-6">{inline(line.slice(4))}</h3>);
    else if (line.startsWith("## ")) blocks.push(<h2 key={blocks.length} className="text-xl font-bold mt-7">{inline(line.slice(3))}</h2>);
    else if (line.startsWith("# ")) blocks.push(<h1 key={blocks.length} className="text-2xl font-bold mt-8">{inline(line.slice(2))}</h1>);
    else blocks.push(<p key={blocks.length} className="leading-8">{inline(line)}</p>);
  });
  flushList();
  return <div className="space-y-3">{blocks}</div>;
}

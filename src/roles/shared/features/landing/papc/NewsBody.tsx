import { Fragment } from "react";

const URL_PATTERN = /(https?:\/\/[^\s<>"]+)/g;

function withLinks(text: string) {
  return text.split(URL_PATTERN).map((part, i) =>
    i % 2 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="font-medium wrap-anywhere text-brand underline underline-offset-4 hover:text-olive-800">
        {part}
        <span className="sr-only"> (เปิดในแท็บใหม่)</span>
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/**
 * แสดงเนื้อหาข่าวจากข้อความธรรมดา: เว้นบรรทัดว่าง = ย่อหน้าใหม่, "## " = หัวข้อย่อย,
 * ทุกบรรทัดขึ้นต้น "- " หรือ "1. " = รายการ, ลิงก์ http(s) กดได้
 */
export function NewsBody({ text }: { text: string }) {
  return (
    <div className="space-y-5 text-base leading-[1.9] text-on-surface-variant sm:text-[17px]">
      {text.split(/\r?\n\s*\r?\n/).map((block, i) => {
        const lines = block.trim().split(/\r?\n/);
        if (lines.length === 1 && lines[0].startsWith("## ")) {
          return <h2 key={i} className="pt-4 text-lg leading-normal font-bold text-foreground sm:text-xl">{lines[0].slice(3)}</h2>;
        }
        const bullet = lines.every((line) => line.startsWith("- "));
        if (bullet || lines.every((line, n) => line.startsWith(`${n + 1}. `))) {
          const List = bullet ? "ul" : "ol";
          return (
            <List key={i} className={`space-y-2 pl-6 marker:text-brand ${bullet ? "list-disc" : "list-decimal"}`}>
              {lines.map((line, n) => <li key={n} className="pl-1">{withLinks(line.replace(/^(-|\d+\.) /, ""))}</li>)}
            </List>
          );
        }
        return <p key={i} className="whitespace-pre-line">{withLinks(block.trim())}</p>;
      })}
    </div>
  );
}

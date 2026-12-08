import type { GuideSection } from "@/domain/training/guide";

export function TrainingGuide({ sections }: { sections: readonly GuideSection[] }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">การคัดเลือก ค่าใช้จ่าย และการวัดผลของหลักสูตรรูปแบบนี้</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="text-sm font-medium">{section.title}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {section.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

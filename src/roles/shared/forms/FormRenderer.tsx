"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FileUploadField } from "@/roles/shared/components/forms/FileUploadField";
import { attachmentStorage } from "@/data/attachments/attachment-store";
import { checkedEvidenceItems, isFileValue, isQualificationAnswer, isRequired, isSignatureValue, isVisible, repeaterRows } from "@/domain/forms/evaluate";
import type {
  FieldDef,
  FieldOption,
  FieldWidth,
  FieldValue,
  FileValue,
  FormAnswers,
  FormContext,
  FormError,
  FormStep,
  QualificationAnswer,
  QualificationNode,
} from "@/domain/forms/schema";

/**
 * วาดฟอร์มจาก schema — ไม่มี logic ของหลักสูตรใด ๆ ในไฟล์นี้
 */
interface RendererProps {
  step: FormStep;
  answers: FormAnswers;
  context: FormContext;
  locked: ReadonlySet<string>;
  errors: readonly FormError[];
  onChange: (fieldId: string, value: FieldValue) => void;
  readOnly?: boolean;
}

const selectClass = "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70";

function errorFor(errors: readonly FormError[], id: string) {
  return errors.find((error) => error.fieldId === id)?.message;
}

function Label({ htmlFor, field, required }: { htmlFor: string; field: FieldDef; required: boolean }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium">
      {field.label}
      {required ? <span className="text-danger"> *</span> : null}
      {field.locked && field.prefill ? <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-2xs font-normal text-muted-foreground">จากทะเบียนสภาฯ</span> : null}
    </label>
  );
}

function OptionList({ name, options, selected, multiple, disabled, onToggle }: {
  name: string; options: readonly FieldOption[]; selected: readonly string[]; multiple: boolean; disabled: boolean; onToggle: (value: string) => void;
}) {
  return (
    <ul className="space-y-2">
      {options.map((option) => (
        <li key={option.value}>
          <label className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm", selected.includes(option.value) ? "border-primary bg-brand-soft/40" : "border-border hover:bg-surface-container-low")}>
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={selected.includes(option.value)}
              disabled={disabled}
              onChange={() => onToggle(option.value)}
            />
            <span>{option.label}</span>
          </label>
          {option.children ? (
            <div className="ml-7 mt-2">
              <OptionList name={name} options={option.children} selected={selected} multiple={multiple} disabled={disabled} onToggle={onToggle} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function toFileValue(file: { name: string; type: string; size: number } | undefined): FileValue | undefined {
  return file ? { name: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString() } : undefined;
}

const ACCEPT_TYPES = { pdf: ["application/pdf"], image: ["image/jpeg", "image/png"] } as const;

/** ภาพย่อ ≤ 240px สำหรับแสดงรูปถ่ายในใบสมัคร PDF (เก็บใน localStorage ได้) */
function imageThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 240 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("อ่านรูปภาพไม่สำเร็จ")); };
    image.src = url;
  });
}

function FileControl({ label, hint, required, accept, value, error, disabled, onChange }: {
  label: string; hint?: string; required: boolean; accept?: "pdf" | "image"; value: FieldValue; error?: string; disabled: boolean; onChange: (value: FieldValue) => void;
}) {
  const file = isFileValue(value) ? value : undefined;
  const [storeError, setStoreError] = useState("");
  // เก็บไฟล์จริงใน Attachment Adapter (IndexedDB) — ใบสมัครเก็บเฉพาะ metadata + ref
  const storeFile = async (raw: File) => {
    setStoreError("");
    try {
      const [ref, dataUrl] = await Promise.all([
        attachmentStorage.put(raw),
        accept === "image" ? imageThumbnail(raw).catch(() => undefined) : Promise.resolve(undefined),
      ]);
      onChange({ ...toFileValue(raw)!, ref, ...(dataUrl ? { dataUrl } : {}) });
    } catch (problem) {
      setStoreError(problem instanceof Error ? problem.message : "เก็บไฟล์ไม่สำเร็จ");
      onChange(null);
    }
  };
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-surface-container-low/50 p-3">
      {file?.dataUrl ? <img src={file.dataUrl} alt="ภาพตัวอย่างรูปถ่าย" className="h-24 w-[4.5rem] shrink-0 rounded-md border border-border object-cover" /> : null}
      <div className="min-w-0 flex-1">
        <FileUploadField
          compact
          label={label}
          description={hint ?? (accept === "pdf" ? "ไฟล์ PDF 1 ไฟล์" : required ? "เอกสารที่ต้องใช้" : "เอกสารทางเลือก")}
          required={required}
          acceptedTypes={accept ? ACCEPT_TYPES[accept] : undefined}
          value={file ? { name: file.name, type: file.type, size: file.size, lastModified: Date.parse(file.uploadedAt) || 0 } : undefined}
          onChange={(next) => { if (!disabled) onChange(toFileValue(next) ?? null); }}
          onFile={disabled ? undefined : (raw) => { void storeFile(raw); }}
          error={error || storeError}
        />
      </div>
    </div>
  );
}

/** ลายมือชื่อดิจิทัล: วาดด้วยเมาส์/นิ้ว เก็บเป็น PNG */
function SignaturePad({ image, disabled, onChange }: { image?: string; disabled: boolean; onChange: (image: string | undefined) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * event.currentTarget.width, y: ((event.clientY - rect.top) / rect.height) * event.currentTarget.height };
  };
  if (image && disabled) return <img src={image} alt="ลายมือชื่อผู้สมัคร" className="h-24 rounded-lg border border-border bg-print-paper" />;
  return (
    <div className="space-y-2">
      {image ? (
        <div className="flex items-end gap-3">
          <img src={image} alt="ลายมือชื่อผู้สมัคร" className="h-24 rounded-lg border border-border bg-print-paper" />
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onChange(undefined)}>ลงชื่อใหม่</Button>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            width={600}
            height={180}
            aria-label="ช่องลงลายมือชื่อ ลากเพื่อเซ็น"
            className={cn("h-36 w-full max-w-xl touch-none rounded-lg border border-dashed border-input bg-print-paper", disabled && "pointer-events-none opacity-60")}
            onPointerDown={(event) => {
              const context = event.currentTarget.getContext("2d");
              if (!context) return;
              drawing.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              context.lineWidth = 3;
              context.lineCap = "round";
              // หมึกเดียวกับหน้าพิมพ์ เพื่อให้ลายเซ็นชัดบนกระดาษทั้งโหมดสว่าง/มืด
              context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--print-ink").trim() || "black";
              const { x, y } = point(event);
              context.beginPath();
              context.moveTo(x, y);
            }}
            onPointerMove={(event) => {
              if (!drawing.current) return;
              const { x, y } = point(event);
              const context = event.currentTarget.getContext("2d");
              context?.lineTo(x, y);
              context?.stroke();
            }}
            onPointerUp={() => { drawing.current = false; }}
          />
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={disabled} onClick={() => { const canvas = canvasRef.current; if (canvas) onChange(canvas.toDataURL("image/png")); }}>ใช้ลายเซ็นนี้</Button>
            <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => { const canvas = canvasRef.current; canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height); }}>ล้าง</Button>
          </div>
        </>
      )}
    </div>
  );
}

function QualificationList({ nodes, answer, fieldId, errors, disabled, onChange, depth = 0 }: {
  nodes: readonly QualificationNode[]; answer: QualificationAnswer; fieldId: string; errors: readonly FormError[]; disabled: boolean; onChange: (next: QualificationAnswer) => void; depth?: number;
}) {
  const toggle = (node: QualificationNode, checked: boolean) => {
    const next = { ...answer };
    const clear = (item: QualificationNode) => { delete next[item.id]; item.children?.forEach(clear); };
    if (checked) next[node.id] = {};
    else clear(node);
    onChange(next);
  };
  return (
    <ul className={cn("space-y-2", depth > 0 && "ml-7 mt-2")}>
      {nodes.map((node) => {
        const checked = Boolean(answer[node.id]);
        const error = errorFor(errors, `${fieldId}.${node.id}`);
        return (
          <li key={node.id}>
            <label className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm", checked ? "border-primary bg-brand-soft/40" : "border-border hover:bg-surface-container-low")}>
              <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={checked} disabled={disabled} onChange={(event) => toggle(node, event.target.checked)} />
              <span>{node.label}{node.children?.length ? <span className="block text-xs text-muted-foreground">เลือกข้อย่อยอย่างน้อย 1 ข้อ แล้วแนบหลักฐานของข้อย่อยนั้น</span> : null}</span>
            </label>
            {checked && !node.children?.length ? (
              <div className="ml-7 mt-2">
                <FileControl
                  label="หลักฐานของข้อนี้ (PDF)"
                  hint="หลักฐานหลายชิ้นให้รวมเป็น PDF ไฟล์เดียว"
                  required
                  accept="pdf"
                  value={answer[node.id]?.file}
                  disabled={disabled}
                  onChange={(file) => onChange({ ...answer, [node.id]: isFileValue(file) ? { file } : {} })}
                  error={error}
                />
              </div>
            ) : error ? <p className="ml-7 mt-1 text-xs text-danger">{error}</p> : null}
            {checked && node.children?.length ? <QualificationList nodes={node.children} answer={answer} fieldId={fieldId} errors={errors} disabled={disabled} onChange={onChange} depth={depth + 1} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function FieldControl({ field, value, answers, context, locked, errors, onChange, readOnly, idPrefix = "" }: {
  field: FieldDef; value: FieldValue; answers: FormAnswers; context: FormContext; locked: boolean; errors: readonly FormError[];
  onChange: (value: FieldValue) => void; readOnly?: boolean; idPrefix?: string;
}) {
  const id = `${idPrefix}${field.id}`;
  const domId = `field-${id.replace(/\./g, "-")}`;
  const required = isRequired(field, answers, context);
  const error = errorFor(errors, id);
  const disabled = Boolean(readOnly || locked);

  if (field.type === "file") {
    return <FileControl label={field.label} hint={field.hint} required={required} accept={field.accept} value={value} error={error} disabled={disabled} onChange={onChange} />;
  }

  if (field.type === "qualifications") {
    const answer = isQualificationAnswer(value) ? value : {};
    return (
      <div className="space-y-5">
        {field.sections.map((section) => (
          <section key={section.id} aria-label={section.title} className="space-y-2">
            <p className="text-sm font-semibold">{section.title}{section.requireAll ? <span className="ml-2 text-xs font-normal text-muted-foreground">(ต้องยืนยันทุกข้อ)</span> : null}</p>
            <QualificationList nodes={section.items} answer={answer} fieldId={id} errors={errors} disabled={disabled} onChange={onChange} />
          </section>
        ))}
      </div>
    );
  }

  if (field.type === "signature") {
    const signature = isSignatureValue(value) ? value : undefined;
    const expected = String(answers[field.nameField] ?? "");
    return (
      <div className="space-y-3 rounded-xl border border-border p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{field.statement}</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            disabled={disabled}
            checked={Boolean(signature?.accepted)}
            onChange={(event) => onChange(event.target.checked ? { accepted: true, signedName: field.draw ? expected : signature?.signedName ?? "", signedAt: new Date().toISOString() } : null)}
          />
          ข้าพเจ้าได้อ่านและขอรับรองตามข้อความข้างต้น
        </label>
        {!field.draw ? (
          <div className="space-y-1.5">
            <label htmlFor={domId} className="text-sm font-medium">ลงชื่อ (พิมพ์ &quot;{expected}&quot;){required ? <span className="text-danger"> *</span> : null}</label>
            <Input
              id={domId}
              disabled={disabled || !signature?.accepted}
              value={signature?.signedName ?? ""}
              onChange={(event) => onChange({ ...signature, accepted: true, signedName: event.target.value, signedAt: new Date().toISOString() })}
            />
          </div>
        ) : null}
        {field.draw ? (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">ลายมือชื่อดิจิทัล{required ? <span className="text-danger"> *</span> : null}</p>
            <SignaturePad
              image={signature?.image}
              disabled={disabled || !signature?.accepted}
              onChange={(image) => signature && onChange({ ...signature, signedName: expected, signedAt: new Date().toISOString(), ...(image ? { image } : { image: undefined }) })}
            />
          </div>
        ) : null}
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>
    );
  }

  if (field.type === "repeater" && field.fixedItems) {
    const rows = repeaterRows(field, value);
    const headerKey = Object.keys(field.fixedItems[0] ?? {})[0];
    const columns = field.fields.filter((child) => child.id !== headerKey);
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{field.label}{required ? <span className="text-danger"> *</span> : null}</legend>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead>
              <tr className="bg-surface-container-low text-left text-xs text-muted-foreground">
                <th scope="col" className="w-44 px-3 py-2 font-medium">{field.fields.find((child) => child.id === headerKey)?.label}</th>
                {columns.map((child) => <th key={child.id} scope="col" className="px-3 py-2 font-medium">{child.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${id}-${index}`} className="border-t border-border align-top">
                  <th scope="row" className="px-3 py-2 text-left font-medium">{String(row[headerKey] ?? "")}</th>
                  {columns.map((child) => {
                    const childId = `${id}.${index}.${child.id}`;
                    const childError = errorFor(errors, childId);
                    const childRequired = isRequired(child, { ...answers, ...(row as FormAnswers) }, context);
                    return (
                      <td key={child.id} className="px-2 py-1.5">
                        <label htmlFor={`field-${childId.replace(/\./g, "-")}`} className="sr-only">{String(row[headerKey] ?? "")} {child.label}</label>
                        <Input
                          id={`field-${childId.replace(/\./g, "-")}`}
                          disabled={disabled}
                          value={typeof row[child.id] === "string" ? row[child.id] as string : ""}
                          placeholder={childRequired ? "จำเป็น" : "—"}
                          aria-invalid={Boolean(childError)}
                          onChange={(event) => onChange(rows.map((item, i) => (i === index ? { ...item, [child.id]: event.target.value } : item)))}
                        />
                        {childError ? <p className="mt-1 text-xs text-danger">{childError}</p> : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </fieldset>
    );
  }

  if (field.type === "repeater") {
    const rows = Array.isArray(value) ? value as Record<string, unknown>[] : [];
    const fixed = Boolean(field.fixedItems);
    return (
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{field.label}{required ? <span className="text-danger"> *</span> : null}</legend>
        {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
        {rows.map((row, index) => (
          <div key={`${id}-${index}`} className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{field.itemLabel} {index + 1}</p>
              {!fixed && !disabled ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => onChange(rows.filter((_, i) => i !== index))}>ลบ</Button>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {field.fields.map((child) => (
                <div key={child.id} className={cn(child.type === "textarea" && "sm:col-span-2")}>
                  <FieldControl
                    field={child}
                    value={row[child.id] as FieldValue}
                    answers={{ ...answers, ...(row as FormAnswers) }}
                    context={context}
                    locked={disabled || (fixed && child.id === Object.keys(field.fixedItems?.[0] ?? {})[0])}
                    errors={errors}
                    idPrefix={`${id}.${index}.`}
                    onChange={(next) => onChange(rows.map((item, i) => (i === index ? { ...item, [child.id]: next } : item)))}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
        {!fixed && !disabled ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, {}])}>
            <span className="material-symbols-outlined text-base" aria-hidden="true">add</span>เพิ่ม{field.itemLabel}
          </Button>
        ) : null}
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </fieldset>
    );
  }

  if (field.type === "radio" || (field.type === "checkbox" && field.options)) {
    const multiple = field.type === "checkbox";
    const selected = multiple ? (Array.isArray(value) ? value as string[] : []) : typeof value === "string" ? [value] : [];
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{field.label}{required ? <span className="text-danger"> *</span> : null}</legend>
        {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
        <OptionList
          name={id}
          options={field.options ?? []}
          selected={selected}
          multiple={multiple}
          disabled={disabled}
          onToggle={(option) => onChange(multiple ? (selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]) : option)}
        />
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </fieldset>
    );
  }

  if (field.type === "checkbox") {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-primary" disabled={disabled} checked={value === true} onChange={(event) => onChange(event.target.checked)} />
        {field.label}{required ? <span className="text-danger"> *</span> : null}
        {error ? <span className="text-xs text-danger">{error}</span> : null}
      </label>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={domId} field={field} required={required} />
      {field.type === "textarea" ? (
        <Textarea id={domId} rows={3} disabled={disabled} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} />
      ) : field.type === "select" ? (
        <select id={domId} className={selectClass} disabled={disabled} value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)}>
          <option value="">— เลือก —</option>
          {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <Input
          id={domId}
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          disabled={disabled}
          readOnly={locked}
          maxLength={field.type === "text" ? field.maxLength : undefined}
          min={field.type === "number" ? field.min : undefined}
          value={value === undefined || value === null ? "" : String(value)}
          onChange={(event) => onChange(field.type === "number" ? (event.target.value === "" ? null : Number(event.target.value)) : event.target.value)}
          aria-invalid={Boolean(error)}
        />
      )}
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}

const widthClass: Record<FieldWidth, string> = {
  quarter: "sm:col-span-3",
  third: "sm:col-span-4",
  half: "sm:col-span-6",
  full: "sm:col-span-12",
};

export function fieldWidth(field: FieldDef): FieldWidth {
  if (field.width) return field.width;
  return field.wide || field.type === "repeater" || field.type === "signature" || field.type === "textarea" || field.type === "qualifications" ? "full" : "half";
}

function FieldGrid({ fields, answers, context, locked, errors, onChange, readOnly }: Omit<RendererProps, "step"> & { fields: readonly FieldDef[] }) {
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-12">
      {fields.filter((field) => isVisible(field, answers, context)).map((field) => (
        <div key={field.id} className={cn("min-w-0", widthClass[fieldWidth(field)])}>
          <FieldControl
            field={field}
            value={answers[field.id]}
            answers={answers}
            context={context}
            locked={locked.has(field.id)}
            errors={errors}
            readOnly={readOnly}
            onChange={(value) => onChange(field.id, value)}
          />
        </div>
      ))}
    </div>
  );
}

export function FormRenderer({ step, answers, context, locked, errors, onChange, readOnly }: RendererProps) {
  const ungrouped = step.fields.filter((field) => !field.group || !step.groups?.some((group) => group.id === field.group));
  const shared = { answers, context, locked, errors, onChange, readOnly };
  return (
    <div className="space-y-5">
      {step.description ? <p className="rounded-xl border border-info-border bg-info-soft px-4 py-3 text-xs text-info-on-soft">{step.description}</p> : null}
      {ungrouped.length > 0 ? <FieldGrid fields={ungrouped} {...shared} /> : null}
      {step.groups?.map((group, index) => {
        const fields = step.fields.filter((field) => field.group === group.id);
        if (!fields.some((field) => isVisible(field, answers, context))) return null;
        return (
          <fieldset key={group.id} className="rounded-2xl border border-border bg-surface-container-low/40 p-4 md:p-5">
            <legend className="sr-only">{group.title}</legend>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{index + 1}</span>
                <div>
                  <p className="font-semibold text-foreground">{group.title}</p>
                  {group.description ? <p className="mt-0.5 text-xs text-muted-foreground">{group.description}</p> : null}
                </div>
              </div>
              {group.copy && !readOnly ? (
                <Button type="button" variant="outline" size="sm" onClick={() => Object.entries(group.copy!.from).forEach(([target, source]) => onChange(target, answers[source] ?? ""))}>
                  <span className="material-symbols-outlined text-base" aria-hidden="true">content_copy</span>{group.copy.label}
                </Button>
              ) : null}
            </div>
            <FieldGrid fields={fields} {...shared} />
          </fieldset>
        );
      })}
    </div>
  );
}

/** ค่าที่อ่านได้สำหรับหน้าสรุป/หน้าพิมพ์ */
export function displayValue(field: FieldDef, value: FieldValue): string {
  if (value === undefined || value === null || value === "") return "—";
  if (field.type === "file") return isFileValue(value) ? `แนบแล้ว: ${value.name}` : "—";
  if (field.type === "signature") return isSignatureValue(value) && value.accepted ? `ลงชื่อ ${value.signedName}${value.image ? " (ลายมือชื่อดิจิทัล)" : ""}` : "—";
  if (field.type === "qualifications") {
    const items = field.sections.flatMap((section) => checkedEvidenceItems({ ...field, sections: [section] }, value));
    return items.map(({ node, file }) => `✓ ${node.label}${file ? ` (แนบ: ${file.name})` : ""}`).join("\n") || "—";
  }
  if ((field.type === "radio" || field.type === "select" || field.type === "checkbox") && "options" in field && field.options) {
    const flat = (options: readonly FieldOption[]): FieldOption[] => options.flatMap((option) => [option, ...(option.children ? flat(option.children) : [])]);
    const labels = flat(field.options);
    const values = Array.isArray(value) ? value as string[] : [String(value)];
    return values.map((item) => labels.find((option) => option.value === item)?.label ?? item).join(", ") || "—";
  }
  if (field.type === "checkbox") return value === true ? "ใช่" : "—";
  if (Array.isArray(value)) return `${value.length} รายการ`;
  return String(value);
}

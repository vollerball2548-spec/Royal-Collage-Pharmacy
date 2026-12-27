/** ความกว้างเนื้อหาของหน้าย่อย (ข่าวสาร กฎหมาย ติดต่อ) ตาม web.pharmacycouncil.org */
export const PAGE_CONTAINER = "mx-auto w-full max-w-[1536px] px-4 sm:w-[90%] sm:px-5";

/** หัวข้อหน้าย่อย (ไม่มีแบนเนอร์) */
export function PageTitle({ title, subtitle, breadcrumb }: { title: string; subtitle: string; breadcrumb?: React.ReactNode }) {
  return (
    <div className={`${PAGE_CONTAINER} pt-8 sm:pt-12`}>
      {breadcrumb}
      <h1 className="text-[28px] leading-tight font-semibold text-foreground sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
    </div>
  );
}

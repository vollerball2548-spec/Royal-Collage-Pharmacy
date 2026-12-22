"use client";

import { useMemo, useState } from "react";
import { FileText, ListFilter } from "lucide-react";
import { LAW_CATEGORIES } from "./data/laws";
import styles from "./DocumentLibrarySection.module.css";

// Layout and law data ported 1:1 from https://pharmacy-web-olive.vercel.app/laws
// (category sidebar + year-grouped list with year sort).

export function DocumentLibrarySection() {
  const [categoryName, setCategoryName] = useState(LAW_CATEGORIES[0].name);
  const [newestFirst, setNewestFirst] = useState(true);

  const category = LAW_CATEGORIES.find((c) => c.name === categoryName) ?? LAW_CATEGORIES[0];

  const groups = useMemo(() => {
    const map = new Map<number, typeof category.items>();
    for (const item of category.items) map.set(item.year, [...(map.get(item.year) ?? []), item]);
    return [...map.entries()]
      .sort(([a], [b]) => (newestFirst ? b - a : a - b))
      .map(([year, items]) => ({ year, items }));
  }, [category, newestFirst]);

  return (
    <section className={styles.section} aria-labelledby="doc-library-heading">
      <h2 id="doc-library-heading" className="sr-only">
        กฎหมายที่เกี่ยวข้อง
      </h2>

      <div className={styles.layoutContainer}>
        <aside className={styles.sidebar}>
          <h3 className={styles.sidebarTitle}>ประเภทกฎหมาย</h3>
          <nav className={styles.sidebarNav} aria-label="ประเภทกฎหมาย">
            {LAW_CATEGORIES.map((c) => (
              <button
                key={c.name}
                type="button"
                className={`${styles.sidebarLink} ${categoryName === c.name ? styles.sidebarLinkActive : ""}`}
                aria-pressed={categoryName === c.name}
                onClick={() => setCategoryName(c.name)}
              >
                {c.name}
              </button>
            ))}
          </nav>
        </aside>

        <div className={styles.listWrapper}>
          <div className={styles.listHeader}>
            <h3 className={styles.listTitle}>{category.name}</h3>
            <button type="button" className={styles.yearSort} onClick={() => setNewestFirst((v) => !v)}>
              <ListFilter size={16} aria-hidden="true" />
              ปีที่ประกาศ {newestFirst ? "↓" : "↑"}
              <span className="sr-only">{newestFirst ? " (ใหม่ไปเก่า)" : " (เก่าไปใหม่)"}</span>
            </button>
          </div>
          <p className={styles.listLabel} aria-live="polite">
            <span className={styles.listCount}>{category.items.length} </span>รายการ
          </p>

          {category.items.length === 0 ? (
            <p className={styles.emptyState}>ไม่พบข้อมูลกฎหมายในหมวดนี้</p>
          ) : (
            <div className={styles.list}>
              {groups.map((g) => (
                <div key={g.year} className={styles.yearGroup}>
                  <div className={styles.yearHeading}>พ.ศ. {g.year}</div>
                  {g.items.map((item) => (
                    <div key={item.url} className={styles.item}>
                      <FileText size={18} className={styles.pdfIcon} aria-hidden="true" />
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.itemLink}>
                        {item.title}
                        <span className="sr-only"> (เปิดในแท็บใหม่)</span>
                      </a>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

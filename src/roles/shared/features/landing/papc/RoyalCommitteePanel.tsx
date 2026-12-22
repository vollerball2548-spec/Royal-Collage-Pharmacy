"use client";

import Image from "next/image";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ROYAL_COMMITTEE, type RoyalCommitteeMember } from "./data/royal-committee";
import styles from "./RoyalCommitteePanel.module.css";

const photoOf = (m: RoyalCommitteeMember) => `/images/royal-committee/${m.slug}.webp`;

// หน้าตาตามหน้า "กรรมการสภา" ของ pharmacycouncildemo.vercel.app: ประธานใบใหญ่ แล้วกริดกรรมการ กด "ดูประวัติ" เปิดหน้าต่างประวัติ
export function RoyalCommitteePanel() {
  const [selected, setSelected] = useState<RoyalCommitteeMember | null>(null);
  const [chair, ...members] = ROYAL_COMMITTEE;

  const card = (m: RoyalCommitteeMember, large = false) => (
    <article key={m.slug} className={`${styles.card} ${large ? styles.cardLg : ""}`}>
      <div className={styles.photoStage}>
        <Image src={photoOf(m)} alt={m.name} fill sizes={large ? "300px" : "220px"} className={styles.photo} />
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.name}>{m.name}</h3>
        <p className={styles.position}>{m.position}</p>
        <p className={styles.role}>{m.role}</p>
        <button type="button" className={styles.bioBtn} onClick={() => setSelected(m)}>
          ดูประวัติ
        </button>
      </div>
    </article>
  );

  return (
    <section className={styles.wrapper} aria-labelledby="royal-committee-heading">
      <h2 id="royal-committee-heading" className={styles.title}>
        คณะกรรมการราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
      </h2>
      <p className={styles.intro}>
        คณะกรรมการราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ประกอบด้วย นายกสภาเภสัชกรรมเป็นประธาน
        ประธานวิทยาลัยในกำกับทั้ง 7 แห่ง ประธานสภาคณบดีคณะเภสัชศาสตร์ฯ ผู้ทรงคุณวุฒิ
        โดยมีเลขาธิการสภาเภสัชกรรมเป็นกรรมการและเลขานุการ
      </p>
      <div className={styles.chairRow}>{card(chair, true)}</div>
      <div className={styles.grid}>{members.map((m) => card(m))}</div>
      <p className={styles.asOf}>ข้อมูล ณ วันที่ 11 มีนาคม พ.ศ. 2568</p>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className={styles.modal}>
            <div className={styles.modalImageBox}>
              <div className={styles.modalPhotoFrame}>
                <Image src={photoOf(selected)} alt={selected.name} fill sizes="260px" className={styles.photo} />
              </div>
            </div>
            <div className={styles.modalContent}>
              <DialogTitle className={styles.modalName}>{selected.name}</DialogTitle>
              <DialogDescription className={styles.modalPosition}>
                {selected.position} · {selected.role}
              </DialogDescription>
              <h4 className={styles.modalBioHeading}>ประวัติส่วนตัว</h4>
              <p className={styles.modalBio}>
                {selected.bio ?? "อยู่ระหว่างรวบรวมข้อมูลประวัติ"}
              </p>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

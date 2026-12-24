import Image from "next/image";
import { ROYAL_COMMITTEE, type RoyalCommitteeMember } from "./data/royal-committee";
import styles from "./RoyalCommitteePanel.module.css";

const photoOf = (m: RoyalCommitteeMember) => `/images/royal-committee/${m.slug}.webp`;

// หน้าตาตามหน้า "กรรมการสภา" ของ pharmacycouncildemo.vercel.app: ประธานใบใหญ่ แล้วกริดกรรมการ
export function RoyalCommitteePanel() {
  const [chair, ...members] = ROYAL_COMMITTEE;

  const card = (m: RoyalCommitteeMember, large = false) => (
    <article key={m.slug} className={`${styles.card} ${large ? styles.cardLg : ""}`}>
      <div className={styles.photoStage}>
        <Image src={photoOf(m)} alt={m.name} fill sizes={large ? "300px" : "220px"} className={styles.photo} />
      </div>
      <div className={styles.cardBody}>
        <h3 className={`${styles.name} ${m.name.length > 28 ? styles.longName : ""}`}>{m.name}</h3>
        {!large && <p className={styles.position}>{m.position}</p>}
        <p className={styles.role}>{m.role}</p>
      </div>
    </article>
  );

  return (
    <section className={styles.wrapper} aria-labelledby="royal-committee-heading">
      <h2 id="royal-committee-heading" className={styles.title}>
        คณะกรรมการบริหารราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย
      </h2>
      <div className={styles.chairRow}>{card(chair, true)}</div>
      <div className={styles.grid}>{members.slice(0, -3).map((m) => card(m))}</div>
      <div className={styles.grid}>{members.slice(-3).map((m) => card(m))}</div>
      <p className={styles.asOf}>ข้อมูล ณ วันที่ 11 มีนาคม พ.ศ. 2568</p>
    </section>
  );
}

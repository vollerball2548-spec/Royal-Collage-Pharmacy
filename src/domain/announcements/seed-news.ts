import type { Announcement, AnnouncementImage } from "./model";

/**
 * ข่าว 6 เรื่องจากไฟล์ PDF ข่าวราชวิทยาลัย (ธ.ค. 2569) — ข้อความตามต้นฉบับ หัวข้อตามที่ผู้ดูแลกำหนด
 * ฟิลด์: summary = คำโปรย, body = เนื้อหาเต็ม (รูปแบบดู NewsBody), image = ภาพปก, gallery = ภาพประกอบ
 */
const image = (file: string, name: string = file): AnnouncementImage => ({
  name, type: "image/jpeg", size: 0, url: `/images/news/${file}`,
});

type NewsSeed = Pick<Announcement, "title" | "category" | "summary" | "body" | "publishedAt" | "pinned" | "image" | "gallery" | "source"> & { slug: string };

const NEWS: readonly NewsSeed[] = [
  {
    slug: "herbal-news",
    title: "เปิดมุมมองสรรพคุณสมุนไพรไทย ใกล้ตัว ใช้อย่างไรให้ได้ประโยชน์และปลอดภัย",
    category: "knowledge",
    summary: "สมุนไพรในบ้านหรือในครัวบางอย่างช่วยยับยั้ง บรรเทา หรือรักษาได้ แต่หากใช้มากไปก็เป็นพิษได้เช่นกัน ฟังได้ในรายการโรงหมอ Thai PBS Podcast",
    body: `สมุนไพรที่อยู่ในบ้านหรือในครัวของเรา บางอย่างสามารถยับยั้ง บรรเทา หรือรักษา เป็นอีกทางเลือกที่หลายคนมองว่าปลอดภัยกว่าหากรับในปริมาณที่พอดี เพราะหากมากไปก็เป็นพิษได้เช่นกัน สมุนไพรใกล้ตัวที่ว่ามีอะไรบ้าง?

## ผู้ร่วมพูดคุย

ภก.นฤทธิ์ เหลืองใส (ภ.22164) ประธานคณะทำงานฝ่ายประชาสัมพันธ์วิทยาลัยเภสัชกรรมสมุนไพร ภายใต้ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย

## วันและเวลา

วันจันทร์ที่ 21 ธันวาคม 2569 เวลา 13:00 น. ทาง Thai PBS Podcast รายการโรงหมอ

## ช่องทางรับฟัง

- Website: https://thaip.bs/rongmhorweb
- YouTube: https://thaip.bs/rongmhoryttp
- Spotify: https://thaip.bs/rongmhorsp
- Apple Podcast: https://thaip.bs/rongmhorap`,
    publishedAt: "2026-12-21T06:00:00.000Z",
    pinned: true,
    image: image("herbal-news.jpg"),
    source: "Thai PBS Podcast รายการโรงหมอ",
  },
  {
    slug: "pharmacotherapy-2027",
    title: "SAVE THE DATE! เตรียมพบกับ Contemporary Review in Pharmacotherapy 2027",
    category: "events",
    summary: "วิทยาลัยเภสัชบำบัดขอเชิญร่วมการประชุมวิชาการประจำปี 2570 วันที่ 4–6 สิงหาคม 2570 ณ โรงแรม S31 สุขุมวิท กรุงเทพมหานคร",
    body: `วิทยาลัยเภสัชบำบัด ภายใต้ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย ขอเชิญเภสัชกรและผู้สนใจเข้าร่วมการประชุมวิชาการประจำปี 2570 ภายใต้หัวข้อ “From Evidence to Impact: Advancing Clinical Pharmacy for Better Patient Outcomes”

จากหลักฐานเชิงประจักษ์สู่การปฏิบัติจริง ร่วมต่อยอดองค์ความรู้และพัฒนางานเภสัชกรรมคลินิก เพื่อยกระดับผลลัพธ์การดูแลผู้ป่วย

## วันและสถานที่

วันที่ 4–6 สิงหาคม 2570
ณ โรงแรม S31 สุขุมวิท กรุงเทพมหานคร

## Academic Sessions

รวบรวมวิทยากรผู้บุกเบิกและผู้เชี่ยวชาญด้านการบริบาลทางเภสัชกรรม ร่วมถ่ายทอดองค์ความรู้ ประสบการณ์ และแนวทางการประยุกต์ใช้ในเวชปฏิบัติ

## Pre-conference Workshops

กิจกรรมอบรมเชิงปฏิบัติการ เพื่อเสริมสร้างทักษะและศักยภาพในการปฏิบัติงานของเภสัชกร

## Poster Presentation

เปิดโอกาสให้เภสัชกรร่วมแลกเปลี่ยนองค์ความรู้และนำเสนอผลงานทางวิชาการ ขอเชิญผู้สนใจเตรียมส่งบทคัดย่อ (Abstract) เพื่อเข้ารับการพิจารณานำเสนอผลงาน

เตรียมกาปฏิทินและวางแผนเข้าร่วมการประชุม พร้อมติดตามรายละเอียดเพิ่มเติมได้เร็ว ๆ นี้ แล้วพบกันในงาน Contemporary Review in Pharmacotherapy 2027 นะคะ`,
    // PDF ไม่ระบุวันที่เผยแพร่ ใช้วันที่นำขึ้นเว็บไซต์
    publishedAt: "2026-12-27T03:00:00.000Z",
    image: image("pharmacotherapy-2027.jpg"),
    source: "วิทยาลัยเภสัชบำบัดแห่งประเทศไทย",
  },
  {
    slug: "pharmacist-training-2027",
    title: "เปิดรับสมัครหลักสูตรฝึกอบรมเภสัชบำบัด ประจำปี 2570",
    category: "recruitment",
    summary: "รับสมัครสอบคัดเลือก 2 หลักสูตร สาขาเภสัชบำบัด วันที่ 19 ตุลาคม – 30 พฤศจิกายน 2569 และสอบวันที่ 25 มกราคม 2570 ในรูปแบบ Online",
    body: `## 1. หลักสูตรการฝึกอบรมเป็นผู้มีความรู้ ความชำนาญในการประกอบวิชาชีพเภสัชกรรม สาขาเภสัชบำบัด

เปิดรับฝึกอบรมใน 9 สถาบัน ได้แก่

1. คณะเภสัชศาสตร์ มหาวิทยาลัยสงขลานครินทร์
2. คณะเภสัชศาสตร์ มหาวิทยาลัยนเรศวร
3. คณะเภสัชศาสตร์ มหาวิทยาลัยขอนแก่น
4. คณะเภสัชศาสตร์ มหาวิทยาลัยมหิดล
5. คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย
6. คณะเภสัชศาสตร์ มหาวิทยาลัยศิลปากร
7. คณะเภสัชศาสตร์ มหาวิทยาลัยเชียงใหม่
8. คณะเภสัชศาสตร์ มหาวิทยาลัยธรรมศาสตร์
9. คณะเภสัชศาสตร์ มหาวิทยาลัยอุบลราชธานี

รายละเอียดเพิ่มเติม: http://go.cphcp.ac.th/Awjq

## 2. หลักสูตรประกาศนียบัตรวิชาชีพเภสัชกรรมชั้นสูง สาขาเภสัชบำบัด

เปิดรับฝึกอบรมใน 6 สถาบัน ได้แก่

1. คณะเภสัชศาสตร์ มหาวิทยาลัยสงขลานครินทร์
2. คณะเภสัชศาสตร์ มหาวิทยาลัยขอนแก่น
3. คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย
4. คณะเภสัชศาสตร์ มหาวิทยาลัยศิลปากร
5. คณะเภสัชศาสตร์ มหาวิทยาลัยเชียงใหม่
6. คณะเภสัชศาสตร์ มหาวิทยาลัยอุบลราชธานี

รายละเอียดเพิ่มเติม: http://go.cphcp.ac.th/0NMe

## กำหนดการและค่าธรรมเนียม

- เปิดรับสมัคร: 19 ตุลาคม – 30 พฤศจิกายน 2569
- ค่าธรรมเนียมสมัครสอบ: 1,000 บาท
- กำหนดสอบ: 25 มกราคม 2570 ในรูปแบบ Online

ผู้สนใจสามารถศึกษารายละเอียด คุณสมบัติผู้สมัคร และขั้นตอนการสมัครได้จากลิงก์ของแต่ละหลักสูตรข้างต้นค่ะ`,
    publishedAt: "2026-10-19T03:00:00.000Z",
    image: image("pharmacist-training-2027.jpg"),
    gallery: [image("pharmacist-training-2027-certificate.jpg", "หลักสูตรประกาศนียบัตรวิชาชีพเภสัชกรรมชั้นสูง สาขาเภสัชบำบัด ปี 2570")],
    source: "วิทยาลัยเภสัชบำบัดแห่งประเทศไทย",
  },
  {
    slug: "thai-traditional-food",
    title: "อาหารกับการดูแลสุขภาพ เรียนรู้การกินให้เหมาะสมตามธาตุเจ้าเรือน",
    category: "knowledge",
    summary: "ชวนฟังโรงหมอพอดแคสต์ เรื่องอาหารกลายเป็นยาป้องกันได้อย่างไร และแต่ละธาตุเจ้าเรือนควรเลือกกินอาหารประเภทใด",
    body: `เชิญชวนทุกท่านร่วมรับฟังความรู้ในรูปแบบเสียงผ่านรายการ “โรงหมอพอดแคสต์ โดย ไทยพีบีเอส”

## หัวข้อ

“จากอาหารกลายเป็นยาป้องกันได้อย่างไร ธาตุเจ้าเรือนตามฉบับแพทย์แผนไทยแต่ละธาตุควรเลือกกินอาหารประเภทใด?”

## ผู้ให้ความรู้

ภญ.ชวัลวลัย เมฆสวัสดิชัย (ภ.10106) หัวหน้ากลุ่มงานการแพทย์แผนไทยและการแพทย์ทางเลือก สำนักงานสาธารณสุขจังหวัดสระบุรี`,
    // PDF ไม่ระบุวันที่เผยแพร่ ใช้วันที่นำขึ้นเว็บไซต์
    publishedAt: "2026-12-27T02:00:00.000Z",
    image: image("thai-traditional-food.jpg"),
    source: "Thai PBS Podcast รายการโรงหมอ",
  },
  {
    slug: "iesa-pharmacy-collaboration",
    title: "ผนึกกำลังพัฒนาศักยภาพเภสัชกรรุ่นใหม่ IESA ร่วมขับเคลื่อนเภสัชกรรมการตลาด",
    category: "news",
    summary: "คณะเภสัชศาสตร์ IESA หารือวิทยาลัยการบริหารเภสัชกิจ วางแนวทางความร่วมมือด้านการเรียนการสอนและการฝึกงาน หลักสูตรเภสัชศาสตรบัณฑิต ควบ MBA",
    body: `ก้าวสำคัญสู่การพัฒนากำลังคนด้านเภสัชการตลาด! คณะเภสัชศาสตร์ IESA ร่วมหารือวิทยาลัยการบริหารเภสัชกิจ เพื่อสร้างความร่วมมือทางวิชาการและการพัฒนากำลังคน

เมื่อวันที่ 6 พฤศจิกายน 2569 ณ ห้อง VIP9 อิมแพคฟอรัม เมืองทองธานี คณะเภสัชศาสตร์ สถาบันวิทยาการประกอบการแห่งอโยธยา (IESA) ร่วมกับผู้บริหารวิทยาลัยการบริหารเภสัชกิจ (ประเทศไทย) ได้ประชุมหารือเพื่อวางแนวทางความร่วมมือในการจัดการเรียนการสอนและการฝึกงานสำหรับนักศึกษา ในหลักสูตรเภสัชศาสตรบัณฑิต ควบ MBA

## ผู้ร่วมหารือ

การหารือในครั้งนี้ได้รับเกียรติจากผู้บริหารของทั้งสองหน่วยงาน ได้แก่

- รศ.ดร.ภญ.วันดี รังสีวิจิตรประภา คณบดี คณะเภสัชศาสตร์ IESA
- ผศ.ดร.ภก.สรวุฒิ รุจิวิพัฒน์ รองคณบดีฝ่ายบริหาร คณะเภสัชศาสตร์ IESA

พร้อมด้วยคณะผู้บริหารจากวิทยาลัยการบริหารเภสัชกิจแห่งประเทศไทย

- รศ.ภก.ดร.กร ศรเลิศล้ำวาณิช ประธานวิทยาลัยการบริหารเภสัชกิจ (ประเทศไทย)
- เภสัชกรผดุงยศ พิสุทธาดามงคล รองผู้อำนวยการวิทยาลัยฯ และอดีตนายกสมาคมเภสัชกรรมการตลาด (ประเทศไทย)
- ภญ.พนิดา ปัญญางาม อุปนายกและที่ปรึกษาสมาคมฯ

## ทิศทางความร่วมมือ

การร่วมมือกันในครั้งนี้นับเป็นก้าวสำคัญในการทำความเข้าใจถึงบทบาทใหม่ของเภสัชกรการตลาด รวมถึงภารกิจของสมาคมฯ ที่กำลังยกระดับและขับเคลื่อนสมาคมการบริหารเภสัชกิจ (ประเทศไทย) เพื่อรองรับการเปลี่ยนแปลงของวงการสุขภาพและการบริบาลทางเภสัชกรรมในยุคปัจจุบัน

ความร่วมมือนี้มุ่งเน้นการบูรณาการองค์ความรู้ด้านเภสัชกรรมการตลาดและการบริหารเภสัชกิจ เข้ากับการจัดการเรียนการสอนจริง รวมถึงการเตรียมความพร้อมและรองรับสถานที่ฝึกงานที่มีประสิทธิภาพสำหรับนักศึกษาในหลักสูตร PharmD - MBA เพื่อปั้นเภสัชกรรุ่นใหม่ที่มีความเชี่ยวชาญทั้งด้านวิชาการและทักษะการบริหารจัดการธุรกิจสุขภาพอย่างครบวงจร`,
    publishedAt: "2026-11-06T03:00:00.000Z",
    image: image("iesa-pharmacy-collaboration.jpg"),
    gallery: [image("iesa-pharmacy-collaboration-2.jpg", "ภาพประกอบ")],
    source: "วิทยาลัยการบริหารเภสัชกิจแห่งประเทศไทย และคณะเภสัชศาสตร์ IESA",
  },
  {
    slug: "world-pharmacists-day-2026",
    title: "World Pharmacists Day 2026 ร่วมยกย่องพลังเภสัชกร เพื่ออนาคตสุขภาพที่ดีกว่า",
    category: "events",
    summary: "ร่วมขอบคุณเภสัชกรทุกคนเนื่องในวันเภสัชกรโลก 25 กันยายน 2569 ภายใต้แนวคิด “Empowering Pharmacists for Healthier Futures”",
    body: `Happy World Pharmacists Day to all my wonderful colleagues and healthcare friends!

This year’s theme “Empowering Pharmacists for Healthier Futures” really hits home. Behind every single prescription and piece of health advice is a whole lot of heart, late nights, and a genuine passion for helping others.

Sending a big appreciation to all the pharmacists out there holding it down on the frontlines. Let’s keep supporting each other and building a healthier tomorrow!

## Celebrate World Pharmacists Day!

Today we honor an essential heartbeat of health care – our pharmacists.

This year’s theme, Empowering Pharmacists for Healthier Futures, reminds us that investing in the expertise, clinical leadership and growth of our pharmacists is a step forward in a better, healthier tomorrow for every patient we serve.

To all pharmacists and clinical pharmacy specialist: Thank you for your dedication, competence and compassion on the front lines of patient care. Let’s keep shaping the future of health together!

Wichai Santimaleeworagun, B. Pharm, M. Pharm, PhD. (Pharm Care), BCIDP
President, College of Pharmacotherapy under The Royal College of Pharmacy of Thailand`,
    publishedAt: "2026-09-25T03:00:00.000Z",
    image: image("world-pharmacists-day-2026.jpg"),
    source: "วิทยาลัยเภสัชบำบัดแห่งประเทศไทย",
  },
];

export const NEWS_ANNOUNCEMENTS: readonly Announcement[] = NEWS.map((item) => ({
  ...item,
  id: `news-${item.slug}`,
  createdAt: item.publishedAt,
  updatedAt: item.publishedAt,
  createdBy: { userId: "seed", userName: "ราชวิทยาลัยเภสัชกรรมแห่งประเทศไทย" },
}));

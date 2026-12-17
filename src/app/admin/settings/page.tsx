"use client";

import { useState, type FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMockDb } from "@/providers/mock-db-provider";
import { toast } from "sonner";
import { createAuditActorSnapshot, useAuditLog } from "@/roles/shared/features/audit";
import { usePortalSession } from "@/roles/shared/features/roles/use-portal-session";
import {
  commitAuditedSystemSettingChange,
  createSystemSettingAuditInput,
  type AuditedSystemSetting,
} from "@/roles/admin/features/governance/system-settings-audit";
import {
  createRegistrationPaymentPolicy,
  formatRegistrationPaymentLocalDateTime,
  getRegistrationPaymentPolicy,
  normalizeRegistrationPaymentTerm,
  parseBangkokLocalDateTime,
  REGISTRATION_PAYMENT_GRACE_DAYS,
  REGISTRATION_PAYMENT_LATE_FEE,
} from "@/roles/shared/features/finance/registration-payment-settings";

function compareTermsDescending(left: string, right: string) {
  const [leftTerm, leftYear] = left.split("/").map(Number);
  const [rightTerm, rightYear] = right.split("/").map(Number);
  return rightYear - leftYear || rightTerm - leftTerm;
}

function RegistrationPaymentWindowForm({ term }: { term: string }) {
  const { isLoaded, settings, updateRegistrationPaymentPolicy } = useMockDb();
  const { session } = usePortalSession();
  const { appendEvent, isReady } = useAuditLog();
  const policy = getRegistrationPaymentPolicy(settings.registrationPaymentPolicies, term);
  const [opensAtDraft, setOpensAtDraft] = useState<string>();
  const [closesAtDraft, setClosesAtDraft] = useState<string>();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const opensAt = opensAtDraft ?? (policy ? formatRegistrationPaymentLocalDateTime(policy.opensAt) : "");
  const closesAt = closesAtDraft ?? (policy ? formatRegistrationPaymentLocalDateTime(policy.closesAt) : "");
  const canEdit = isLoaded && isReady && session?.role === "super_admin";

  const savePolicy = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit) return;

    try {
      const nextPolicy = createRegistrationPaymentPolicy({ term, opensAt, closesAt });
      if (!reason.trim()) {
        setError("กรุณาระบุเหตุผลก่อนบันทึกช่วงรับชำระเงิน");
        return;
      }

      const result = commitAuditedSystemSettingChange({
        appendAudit: () => appendEvent({
          actor: createAuditActorSnapshot(session),
          action: "business_record.update",
          resource: {
            type: "system_setting",
            id: `registrationPaymentPolicy:${nextPolicy.term}`,
            label: `ช่วงรับชำระค่าลงทะเบียนเรียน ${nextPolicy.term}`,
            organisationId: session.organisation.id,
          },
          before: policy ?? null,
          after: nextPolicy,
          reason: reason.trim(),
          evidenceReference: "workspace:/admin/settings",
        }),
        commit: () => updateRegistrationPaymentPolicy(nextPolicy),
      });
      if (result === "audit_failed") {
        setError("บันทึกประวัติการทำรายการไม่สำเร็จ จึงยังไม่เปลี่ยนช่วงรับชำระเงิน");
        return;
      }

      setOpensAtDraft(undefined);
      setClosesAtDraft(undefined);
      setReason("");
      setError("");
      toast.success(`บันทึกช่วงรับชำระค่าลงทะเบียนเรียน ภาค ${nextPolicy.term} แล้ว`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "บันทึกช่วงรับชำระเงินไม่สำเร็จ");
    }
  };

  return (
    <form className="space-y-4" onSubmit={savePolicy}>
      <fieldset className="space-y-4" disabled={!canEdit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="registration-payment-opens" className="text-sm font-medium">วันและเวลาเปิดรับชำระ</label>
            <Input
              id="registration-payment-opens"
              type="datetime-local"
              step="1"
              required
              value={opensAt}
              onChange={(event) => { setOpensAtDraft(event.target.value); setError(""); }}
              aria-describedby="registration-payment-time-zone"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="registration-payment-closes" className="text-sm font-medium">วันและเวลาปิดรับชำระปกติ</label>
            <Input
              id="registration-payment-closes"
              type="datetime-local"
              step="1"
              required
              value={closesAt}
              onChange={(event) => { setClosesAtDraft(event.target.value); setError(""); }}
              aria-describedby="registration-payment-time-zone"
            />
          </div>
        </div>
        <p id="registration-payment-time-zone" className="text-xs text-muted-foreground">ใช้เวลาไทย (UTC+7) สำหรับทั้งสองช่อง</p>
        <div className="space-y-2">
          <label htmlFor="registration-payment-reason" className="text-sm font-medium">เหตุผลการเปลี่ยนแปลง</label>
          <Textarea
            id="registration-payment-reason"
            required
            value={reason}
            onChange={(event) => { setReason(event.target.value); setError(""); }}
            placeholder="ระบุเหตุผลสำหรับตรวจสอบย้อนหลัง"
          />
        </div>
        {error && <p role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger-on-soft">{error}</p>}
        <Button type="submit" className="bg-brand text-brand-foreground hover:bg-brand-deep">บันทึกช่วงรับชำระเงิน</Button>
      </fieldset>
    </form>
  );
}

function RegistrationWindowCard() {
  const { isLoaded, settings, updateSettings } = useMockDb();
  const { session } = usePortalSession();
  const { appendEvent, isReady } = useAuditLog();
  const [opensAtDraft, setOpensAtDraft] = useState<string>();
  const [closesAtDraft, setClosesAtDraft] = useState<string>();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const opensAt = opensAtDraft ?? formatRegistrationPaymentLocalDateTime(settings.registrationOpensAt);
  const closesAt = closesAtDraft ?? formatRegistrationPaymentLocalDateTime(settings.registrationClosesAt);
  const canEdit = isLoaded && isReady && session?.role === "super_admin";

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit) return;
    const registrationOpensAt = parseBangkokLocalDateTime(opensAt);
    const registrationClosesAt = parseBangkokLocalDateTime(closesAt);
    if (!registrationOpensAt || !registrationClosesAt) return setError("กรุณาระบุวันและเวลาเปิดและปิดลงทะเบียนให้ถูกต้อง");
    if (Date.parse(registrationClosesAt) <= Date.parse(registrationOpensAt)) return setError("วันและเวลาปิดลงทะเบียนต้องอยู่หลังวันและเวลาเปิดลงทะเบียน");
    if (!reason.trim()) return setError("กรุณาระบุเหตุผลก่อนบันทึกช่วงลงทะเบียน");

    const after = { registrationOpensAt, registrationClosesAt };
    const result = commitAuditedSystemSettingChange({
      appendAudit: () => appendEvent({
        actor: createAuditActorSnapshot(session),
        action: "business_record.update",
        resource: { type: "system_setting", id: "registrationWindow", label: "ช่วงลงทะเบียนรายวิชา", organisationId: session.organisation.id },
        before: { registrationOpensAt: settings.registrationOpensAt, registrationClosesAt: settings.registrationClosesAt },
        after,
        reason: reason.trim(),
        evidenceReference: "workspace:/admin/settings",
      }),
      commit: () => updateSettings(after),
    });
    if (result === "audit_failed") return setError("บันทึกประวัติการทำรายการไม่สำเร็จ จึงยังไม่เปลี่ยนช่วงลงทะเบียน");
    setOpensAtDraft(undefined);
    setClosesAtDraft(undefined);
    setReason("");
    setError("");
    toast.success("บันทึกช่วงลงทะเบียนรายวิชาแล้ว");
  };

  return (
    <Card className="shadow-sm border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">event_available</span>
          ช่วงลงทะเบียนรายวิชา
        </CardTitle>
        <CardDescription>ผู้เข้าศึกษาลงทะเบียนและเพิ่ม-ถอนรายวิชาได้เฉพาะในช่วงนี้ และต้องเปิดใช้งานระบบลงทะเบียนรายวิชาด้วย</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save}>
          <fieldset className="space-y-4" disabled={!canEdit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="registration-window-opens" className="text-sm font-medium">วันและเวลาเปิดลงทะเบียน</label>
                <Input id="registration-window-opens" type="datetime-local" step="1" required value={opensAt} onChange={(event) => { setOpensAtDraft(event.target.value); setError(""); }} aria-describedby="registration-window-time-zone" />
              </div>
              <div className="space-y-2">
                <label htmlFor="registration-window-closes" className="text-sm font-medium">วันและเวลาปิดลงทะเบียน</label>
                <Input id="registration-window-closes" type="datetime-local" step="1" required value={closesAt} onChange={(event) => { setClosesAtDraft(event.target.value); setError(""); }} aria-describedby="registration-window-time-zone" />
              </div>
            </div>
            <p id="registration-window-time-zone" className="text-xs text-muted-foreground">ใช้เวลาไทย (UTC+7) สำหรับทั้งสองช่อง</p>
            <div className="space-y-2">
              <label htmlFor="registration-window-reason" className="text-sm font-medium">เหตุผลที่เปลี่ยนช่วงลงทะเบียน</label>
              <Textarea id="registration-window-reason" required value={reason} onChange={(event) => { setReason(event.target.value); setError(""); }} placeholder="ระบุเหตุผลสำหรับตรวจสอบย้อนหลัง" />
            </div>
            {error && <p role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger-on-soft">{error}</p>}
            <Button type="submit" className="bg-brand text-brand-foreground hover:bg-brand-deep">บันทึกช่วงลงทะเบียน</Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function RegistrationPaymentSettingsCard() {
  const { settings, courseOfferings } = useMockDb();
  const [selectedTerm, setSelectedTerm] = useState<string>();
  const openTerms = new Set<string>();
  const knownTerms = new Set(Object.keys(settings.registrationPaymentPolicies ?? {}));

  for (const offering of courseOfferings) {
    const term = normalizeRegistrationPaymentTerm(offering.term);
    if (!term) continue;
    knownTerms.add(term);
    if (offering.status === "open") openTerms.add(term);
  }

  const termOptions = [...knownTerms].sort(compareTermsDescending);
  const activeTerm = [...openTerms].sort(compareTermsDescending)[0] ?? termOptions[0] ?? "";
  const displayTerm = selectedTerm ?? activeTerm;
  const term = normalizeRegistrationPaymentTerm(displayTerm);
  const invalidTerm = Boolean(displayTerm.trim() && !term);
  const policy = term ? getRegistrationPaymentPolicy(settings.registrationPaymentPolicies, term) : undefined;

  return (
    <Card className="shadow-sm border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">payments</span>
          ช่วงรับชำระค่าลงทะเบียนเรียน
        </CardTitle>
        <CardDescription>กำหนดช่วงรับชำระของแต่ละภาคการศึกษา แยกจากการเปิดลงทะเบียนรายวิชา</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="registration-payment-term" className="text-sm font-medium">ภาคการศึกษา</label>
          <Input
            id="registration-payment-term"
            list="registration-payment-terms"
            value={displayTerm}
            onChange={(event) => setSelectedTerm(event.target.value)}
            placeholder="เช่น 1/2569"
            className="max-w-xs"
            aria-invalid={invalidTerm}
            aria-describedby="registration-payment-term-help"
          />
          <datalist id="registration-payment-terms">
            {termOptions.map((option) => <option key={option} value={option} />)}
          </datalist>
          <p id="registration-payment-term-help" className="text-xs text-muted-foreground">
            {invalidTerm
              ? "กรุณาระบุภาค 1 หรือ 2 ตามด้วยปี พ.ศ. 4 หลัก เช่น 1/2569"
              : "เลือกภาคการศึกษาที่มีอยู่ หรือพิมพ์ภาคการศึกษาใหม่ในรูปแบบ ภาค/ปี พ.ศ."}
          </p>
          {term && !policy && <p className="text-sm text-muted-foreground">ภาคการศึกษานี้ยังไม่ได้กำหนดช่วงรับชำระเงิน</p>}
        </div>
        <dl className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">ระยะผ่อนผันหลังปิดรับชำระปกติ</dt>
            <dd className="font-semibold">{REGISTRATION_PAYMENT_GRACE_DAYS} วัน</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">ค่าปรับชำระล่าช้า</dt>
            <dd className="font-semibold">{REGISTRATION_PAYMENT_LATE_FEE} บาท</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">ระบบคิดค่าปรับเมื่อชำระในช่วงผ่อนผัน และปิดรับชำระเมื่อหมดช่วงผ่อนผัน</p>
        {term && <RegistrationPaymentWindowForm key={term} term={term} />}
      </CardContent>
    </Card>
  );
}

export default function AdminSettingsPage() {
  const { settings, updateSettings } = useMockDb();
  const { session } = usePortalSession();
  const { appendEvent, isReady: isAuditReady } = useAuditLog();
  const [settingReason, setSettingReason] = useState("");
  const [settingError, setSettingError] = useState("");

  const handleToggle = (setting: AuditedSystemSetting, label: string) => {
    if (!session || session.role !== "super_admin") {
      setSettingError("ต้องมีสิทธิ์ผู้ดูแลระบบสูงสุดจึงจะเปลี่ยนการตั้งค่าระบบได้");
      return;
    }
    if (!settingReason.trim()) {
      setSettingError("กรุณาระบุเหตุผลก่อนเปิดหรือปิดบริการ");
      return;
    }
    const before = settings[setting];
    const after = !before;
    try {
      const result = commitAuditedSystemSettingChange({
        appendAudit: () => appendEvent(createSystemSettingAuditInput({
          session,
          setting,
          before,
          after,
          reason: settingReason,
        })),
        commit: () => updateSettings({ [setting]: after }),
      });
      if (result === "audit_failed") {
        setSettingError("บันทึกประวัติการทำรายการไม่สำเร็จ สถานะของบริการจึงยังไม่เปลี่ยน");
        return;
      }
      setSettingError("");
      setSettingReason("");
      toast.success(`${label} ${after ? "เปิด" : "ปิด"}ใช้งานแล้ว`);
    } catch (error) {
      setSettingError(error instanceof Error ? error.message : "เปลี่ยนการตั้งค่าระบบไม่สำเร็จ");
    }
  };
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">ตั้งค่าระบบ</h1>
        <p className="text-muted-foreground mt-1">จัดการผู้ดูแลระบบและตั้งค่าการทำงานหลักของเว็บไซต์</p>
      </div>

      <div className="space-y-6 mt-6">
        {/* Admin Management */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><span className="material-symbols-outlined text-primary">admin_panel_settings</span> จัดการผู้ดูแลระบบ</CardTitle>
            <CardDescription>เพิ่ม ลบ หรือแก้ไขสิทธิ์การเข้าถึงของแอดมินในระบบ</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-4">
                <Input placeholder="กรอกอีเมลเพื่อเชิญแอดมินใหม่..." className="max-w-md" />
                <Button className="bg-brand hover:bg-brand-deep text-brand-foreground">ส่งคำเชิญ</Button>
              </div>

              <div className="mt-6 border rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-surface-container-low text-content-muted border-b">
                    <tr>
                      <th className="px-4 py-3 font-medium">ชื่อผู้ใช้งาน</th>
                      <th className="px-4 py-3 font-medium">อีเมล</th>
                      <th className="px-4 py-3 font-medium">บทบาท</th>
                      <th className="px-4 py-3 font-medium text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    <tr>
                      <td className="px-4 py-3 font-medium text-foreground">ผู้ดูแลระบบ</td>
                      <td className="px-4 py-3 text-muted-foreground">admin@pharmacy.or.th</td>
                      <td className="px-4 py-3"><span className="px-2 py-1 bg-brand-soft text-brand-on-soft rounded-full text-xs font-medium">ผู้ดูแลระบบสูงสุด</span></td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" className="text-muted-foreground" disabled>ไม่อนุญาตให้ลบ</Button>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-foreground">ภญ. ปาริชาติ สุขเกษม</td>
                      <td className="px-4 py-3 text-muted-foreground">parichat@pharmacy.or.th</td>
                      <td className="px-4 py-3"><span className="px-2 py-1 bg-info-soft text-info-on-soft rounded-full text-xs font-medium">เจ้าหน้าที่ราชวิทยาลัย</span></td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" className="text-danger hover:text-danger/90 hover:bg-danger-soft">ลบสิทธิ์</Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Toggles */}
        <Card className="shadow-sm border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><span className="material-symbols-outlined text-primary">toggle_on</span> เปิด-ปิดระบบบริการ</CardTitle>
            <CardDescription>ควบคุมการใช้งานความสามารถต่างๆ ของผู้เข้าศึกษาตามช่วงเวลาที่กำหนด</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="system-setting-reason" className="text-sm font-medium text-foreground">
                  เหตุผลการเปลี่ยนแปลง <span className="text-danger">*</span>
                </label>
                <Textarea
                  id="system-setting-reason"
                  value={settingReason}
                  onChange={(event) => { setSettingReason(event.target.value); setSettingError(""); }}
                  placeholder="ระบุเหตุผลที่ตรวจสอบย้อนหลังได้ก่อนเปิดหรือปิดบริการ"
                  aria-invalid={Boolean(settingError && !settingReason.trim())}
                  aria-describedby={settingError ? "system-setting-error" : "system-setting-help"}
                />
                <p id="system-setting-help" className="text-xs text-muted-foreground">ก่อนเปลี่ยนสถานะ ระบบจะบันทึกผู้ดำเนินการ ขอบเขตสิทธิ์ สถานะเดิมและสถานะใหม่ เหตุผล และเวลา</p>
                {settingError ? <p id="system-setting-error" role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger-on-soft">{settingError}</p> : null}
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-semibold text-foreground">ระบบรับสมัครผู้เข้าศึกษาใหม่</h4>
                  <p className="text-sm text-content-muted">เปิดให้ผู้เข้าศึกษาส่งใบสมัครเข้าฝึกอบรม</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${settings.admissionOpen ? 'text-success' : 'text-content-muted'}`}>
                    {settings.admissionOpen ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.admissionOpen}
                    aria-label="เปิดหรือปิดระบบรับสมัครผู้เข้าศึกษาใหม่"
                    disabled={!isAuditReady}
                    onClick={() => handleToggle("admissionOpen", "ระบบรับสมัครผู้เข้าศึกษาใหม่")}
                    className={`w-12 h-6 rounded-full relative shadow-inner transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${settings.admissionOpen ? 'bg-success' : 'bg-surface-container-low'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-content-inverse rounded-full shadow transition-all ${settings.admissionOpen ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg bg-surface-container">
                <div>
                  <h4 className="font-semibold text-foreground">ระบบลงทะเบียนรายวิชา</h4>
                  <p className="text-sm text-content-muted">เปิดให้ผู้เข้าศึกษาลงทะเบียนเรียนในเทอมปัจจุบัน</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${settings.registrationOpen ? 'text-success' : 'text-content-muted'}`}>
                    {settings.registrationOpen ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.registrationOpen}
                    aria-label="เปิดหรือปิดระบบลงทะเบียนรายวิชา"
                    disabled={!isAuditReady}
                    onClick={() => handleToggle("registrationOpen", "ระบบลงทะเบียนรายวิชา")}
                    className={`w-12 h-6 rounded-full relative shadow-inner transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${settings.registrationOpen ? 'bg-success' : 'bg-surface-container-low'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-content-inverse rounded-full shadow transition-all ${settings.registrationOpen ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              </div>
              
            </div>
            
            <div className="mt-6 flex justify-end">
              <p className="text-xs text-muted-foreground">สถานะของบริการจะเปลี่ยนทันทีที่บันทึกประวัติการทำรายการสำเร็จ</p>
            </div>
          </CardContent>
        </Card>
        <RegistrationWindowCard />
        <RegistrationPaymentSettingsCard />
      </div>
    </div>
  );
}

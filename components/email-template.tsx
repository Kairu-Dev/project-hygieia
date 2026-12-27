import React from 'react';
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from '@react-email/components';
import { getAppBaseUrl } from '@/lib/app-url';
import { formatDoctorName } from '@/lib/format-doctor';

export type EmailBadgeTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

export interface HygieiaEmailShellProps {
  previewText: string;
  badgeLabel: string;
  badgeTone?: EmailBadgeTone;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footerNote?: string;
}

export interface EmailSummaryItem {
  label: string;
  value: string;
  mono?: boolean;
}

export interface ReferralEmailProps {
  patientName: string;
  referringDoctorName: string;
  referredDoctorName: string;
  referredDepartment: string;
  referralType: string;
  urgency: string;
  reasonForReferral: string;
  referralNumber: string;
  appointmentInstructions?: string;
}

export interface DoctorWelcomeEmailProps {
  doctorName: string;
  doctorEmail: string;
  adminName: string;
  specialization: string;
  department: string;
  licenseNumber: string;
  workSchedule: Array<{
    day: string;
    start_time?: string;
    close_time?: string;
  }>;
}

export interface StaffWelcomeEmailProps {
  staffName: string;
  staffEmail: string;
  adminName: string;
  role: string;
  department?: string;
  licenseNumber?: string;
  phone: string;
  address: string;
}

export interface AppointmentEmailProps {
  patientName: string;
  doctorName: string;
  appointmentDate: Date;
  appointmentTime: string;
  appointmentType: string;
  reason?: string;
}

export interface PaymentReceiptEmailProps {
  patientName: string;
  receiptNumber: string;
  paymentDate: Date;
  amountPaid: number;
  currency?: string;
  paymentMethod: string;
  status?: 'PAID' | 'PARTIAL';
  doctorName?: string;
  referenceNumber?: string;
  items?: Array<{
    label: string;
    amount: number;
  }>;
  balanceDue?: number;
}

const BADGE_STYLES: Record<EmailBadgeTone, { bg: string; fg: string; border: string }> = {
  brand: { bg: '#EFF6FF', fg: '#1D4ED8', border: '#BFDBFE' },
  success: { bg: '#ECFDF5', fg: '#047857', border: '#A7F3D0' },
  warning: { bg: '#FFFBEB', fg: '#B45309', border: '#FDE68A' },
  danger: { bg: '#FEF2F2', fg: '#B91C1C', border: '#FECACA' },
  neutral: { bg: '#F1F5F9', fg: '#334155', border: '#E2E8F0' },
};

const CTA_COLORS: Record<EmailBadgeTone, string> = {
  brand: '#1D4ED8',
  success: '#059669',
  warning: '#B45309',
  danger: '#B91C1C',
  neutral: '#0F172A',
};

const styles = {
  body: {
    backgroundColor: '#F8FAFC',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    margin: '0',
    padding: '24px 0',
    color: '#0F172A',
  },
  container: {
    margin: '0 auto',
    padding: '0 16px',
    maxWidth: '600px',
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden' as const,
  },
  brandBar: {
    backgroundColor: '#0F172A',
    padding: '20px 28px',
  },
  brandMark: {
    color: '#FFFFFF',
    fontSize: '18px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    margin: '0',
    lineHeight: '1.2',
  },
  brandTagline: {
    color: '#94A3B8',
    fontSize: '12px',
    margin: '4px 0 0 0',
    lineHeight: '1.3',
  },
  content: {
    padding: '28px 28px 24px 28px',
  },
  heading: {
    color: '#0F172A',
    fontSize: '22px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    lineHeight: '1.3',
    margin: '14px 0 6px 0',
  },
  subtitle: {
    color: '#475569',
    fontSize: '14px',
    lineHeight: '1.5',
    margin: '0 0 20px 0',
  },
  text: {
    color: '#334155',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '0 0 14px 0',
  },
  summaryCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '16px 18px',
    margin: '18px 0',
  },
  summaryTitle: {
    color: '#0F172A',
    fontSize: '12px',
    fontWeight: '700',
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    margin: '0 0 10px 0',
  },
  summaryRow: {
    padding: '6px 0',
    borderBottom: '1px solid #E2E8F0',
  },
  summaryRowLast: {
    padding: '6px 0 2px 0',
  },
  summaryLabel: {
    color: '#64748B',
    fontSize: '13px',
    margin: '0',
    lineHeight: '1.4',
  },
  summaryValue: {
    color: '#0F172A',
    fontSize: '13px',
    fontWeight: '600',
    margin: '0',
    lineHeight: '1.4',
    textAlign: 'right' as const,
  },
  noticeBox: {
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    borderRadius: '10px',
    padding: '14px 16px',
    margin: '18px 0',
  },
  noticeText: {
    color: '#92400E',
    fontSize: '13px',
    lineHeight: '1.55',
    margin: '0',
  },
  buttonWrap: {
    margin: '22px 0',
    textAlign: 'center' as const,
  },
  button: {
    borderRadius: '10px',
    color: '#FFFFFF',
    fontSize: '14px',
    fontWeight: '600',
    textDecoration: 'none',
    textAlign: 'center' as const,
    display: 'inline-block',
    padding: '12px 24px',
  },
  signOff: {
    color: '#334155',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: '18px 0 0 0',
  },
  hr: {
    borderColor: '#E2E8F0',
    margin: '0',
  },
  footer: {
    padding: '18px 28px',
    backgroundColor: '#F8FAFC',
  },
  footerText: {
    color: '#64748B',
    fontSize: '12px',
    lineHeight: '1.5',
    textAlign: 'center' as const,
    margin: '0',
  },
};

function formatDateLong(date: Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatMoney(amount: number, currency = 'PHP'): string {
  try {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function convertTo12Hour(time24: string): string {
  if (!time24) return 'Not specified';
  const [hoursStr, minutesStr] = time24.split(':');
  const hours = parseInt(hoursStr, 10);
  if (Number.isNaN(hours)) return time24;
  if (hours === 0) return `12:${minutesStr} AM`;
  if (hours === 12) return `12:${minutesStr} PM`;
  if (hours < 12) return `${hours}:${minutesStr} AM`;
  return `${hours - 12}:${minutesStr} PM`;
}

function formatRoleLabel(role: string): string {
  switch (role) {
    case 'NURSE':
      return 'Nurse';
    case 'LAB_TECHNICIAN':
      return 'Laboratory Technician';
    case 'PHYSICAL_THERAPIST':
      return 'Physical Therapist';
    case 'CASHIER':
      return 'Cashier';
    default:
      return role;
  }
}

export const HygieiaEmailShell: React.FC<HygieiaEmailShellProps> = ({
  previewText,
  badgeLabel,
  badgeTone = 'brand',
  title,
  subtitle,
  children,
  footerNote = 'This is an automated message from Hygieia. Please do not reply directly to this email.',
}) => {
  const badge = BADGE_STYLES[badgeTone];

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.card}>
            <Section style={styles.brandBar}>
              <Row>
                <Column>
                  <Text style={styles.brandMark}>Hygieia</Text>
                  <Text style={styles.brandTagline}>Clinical Care &amp; Patient Portal</Text>
                </Column>
              </Row>
            </Section>

            <Section style={styles.content}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: badge.bg,
                  color: badge.fg,
                  border: `1px solid ${badge.border}`,
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                {badgeLabel}
              </span>

              <Heading style={styles.heading}>{title}</Heading>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

              {children}
            </Section>

            <Hr style={styles.hr} />
            <Section style={styles.footer}>
              <Text style={styles.footerText}>
                &copy; {new Date().getFullYear()} Hygieia. All rights reserved.
              </Text>
              <Text style={{ ...styles.footerText, marginTop: '4px' }}>{footerNote}</Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

const SummaryCard: React.FC<{ heading: string; items: EmailSummaryItem[] }> = ({
  heading,
  items,
}) => (
  <Section style={styles.summaryCard}>
    <Text style={styles.summaryTitle}>{heading}</Text>
    {items.map((item, idx) => {
      const isLast = idx === items.length - 1;
      return (
        <Row key={`${item.label}-${idx}`} style={isLast ? styles.summaryRowLast : styles.summaryRow}>
          <Column style={{ width: '42%' }}>
            <Text style={styles.summaryLabel}>{item.label}</Text>
          </Column>
          <Column style={{ width: '58%' }}>
            <Text
              style={{
                ...styles.summaryValue,
                fontFamily: item.mono
                  ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
                  : undefined,
              }}
            >
              {item.value}
            </Text>
          </Column>
        </Row>
      );
    })}
  </Section>
);

export const ScheduledAppointmentEmail: React.FC<AppointmentEmailProps> = ({
  patientName,
  doctorName,
  appointmentDate,
  appointmentTime,
  appointmentType,
  reason,
}) => {
  const displayDoctorName = formatDoctorName(doctorName);
  const portalUrl = `${getAppBaseUrl()}/patient`;
  const items: EmailSummaryItem[] = [
    { label: 'Doctor', value: displayDoctorName },
    { label: 'Date', value: formatDateLong(appointmentDate) },
    { label: 'Time', value: appointmentTime },
    { label: 'Visit Type', value: appointmentType },
    ...(reason ? [{ label: 'Notes', value: reason }] : []),
  ];

  return (
    <HygieiaEmailShell
      previewText="Your Hygieia appointment has been scheduled"
      badgeLabel="Confirmed"
      badgeTone="brand"
      title="Appointment Confirmation"
      subtitle={`Scheduled with ${displayDoctorName}`}
    >
      <Text style={styles.text}>Dear {patientName},</Text>
      <Text style={styles.text}>
        We&apos;re pleased to inform you that your appointment has been <strong>scheduled</strong>{' '}
        with {displayDoctorName}.
      </Text>

      <SummaryCard heading="Appointment Details" items={items} />

      <Text style={styles.text}>
        Please arrive 15 minutes before your scheduled appointment time. If you need to reschedule
        or cancel, please notify us at least 24 hours in advance.
      </Text>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.brand }}
          href={portalUrl}
        >
          View Your Appointments
        </Button>
      </Section>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        The Hygieia Care Team
      </Text>
    </HygieiaEmailShell>
  );
};

export const CancelledAppointmentEmail: React.FC<AppointmentEmailProps> = ({
  patientName,
  doctorName,
  appointmentDate,
  appointmentTime,
  appointmentType,
  reason,
}) => {
  const displayDoctorName = formatDoctorName(doctorName);
  const portalUrl = `${getAppBaseUrl()}/patient`;
  const items: EmailSummaryItem[] = [
    { label: 'Doctor', value: displayDoctorName },
    { label: 'Date', value: formatDateLong(appointmentDate) },
    { label: 'Time', value: appointmentTime },
    { label: 'Visit Type', value: appointmentType },
    ...(reason ? [{ label: 'Reason', value: reason }] : []),
  ];

  return (
    <HygieiaEmailShell
      previewText="Your Hygieia appointment has been cancelled"
      badgeLabel="Cancelled"
      badgeTone="danger"
      title="Appointment Cancellation"
      subtitle={`Update for your visit with ${displayDoctorName}`}
    >
      <Text style={styles.text}>Dear {patientName},</Text>
      <Text style={styles.text}>
        We regret to inform you that your appointment with {displayDoctorName} has been{' '}
        <strong>cancelled</strong>.
      </Text>

      <SummaryCard heading="Cancelled Appointment" items={items} />

      <Text style={styles.text}>
        We apologize for any inconvenience this may cause. Use the button below to book a new
        appointment at a more convenient time.
      </Text>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.danger }}
          href={portalUrl}
        >
          Reschedule Appointment
        </Button>
      </Section>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        The Hygieia Care Team
      </Text>
    </HygieiaEmailShell>
  );
};

export const CompletedAppointmentEmail: React.FC<AppointmentEmailProps> = ({
  patientName,
  doctorName,
  appointmentDate,
  appointmentTime,
  appointmentType,
}) => {
  const displayDoctorName = formatDoctorName(doctorName);
  const billingUrl = `${getAppBaseUrl()}/record/billing/patient`;
  const items: EmailSummaryItem[] = [
    { label: 'Doctor', value: displayDoctorName },
    { label: 'Date', value: formatDateLong(appointmentDate) },
    { label: 'Time', value: appointmentTime },
    { label: 'Visit Type', value: appointmentType },
  ];

  return (
    <HygieiaEmailShell
      previewText="Your Hygieia appointment has been completed"
      badgeLabel="Completed"
      badgeTone="success"
      title="Appointment Completed"
      subtitle="Thank you for visiting Hygieia"
    >
      <Text style={styles.text}>Dear {patientName},</Text>
      <Text style={styles.text}>
        We hope you had a positive experience during your recent visit. Your appointment with{' '}
        {displayDoctorName} has been marked as <strong>completed</strong>.
      </Text>

      <SummaryCard heading="Visit Summary" items={items} />

      <Text style={styles.text}>
        <strong>Next Steps:</strong> Please proceed to payment/billing to complete your visit. You
        can settle your statement at the front desk or through the Hygieia online billing portal.
      </Text>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.brand }}
          href={billingUrl}
        >
          Proceed to Payment/Billing
        </Button>
      </Section>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        {displayDoctorName} &amp; The Hygieia Care Team
      </Text>
    </HygieiaEmailShell>
  );
};

export const PaymentReceiptEmail: React.FC<PaymentReceiptEmailProps> = ({
  patientName,
  receiptNumber,
  paymentDate,
  amountPaid,
  currency = 'PHP',
  paymentMethod,
  status = 'PAID',
  doctorName,
  referenceNumber,
  items = [],
  balanceDue = 0,
}) => {
  const billingUrl = `${getAppBaseUrl()}/record/billing/patient`;
  const isPaid = status === 'PAID' && balanceDue <= 0;
  const summaryItems: EmailSummaryItem[] = [
    { label: 'Receipt / e-SOA No.', value: receiptNumber, mono: true },
    { label: 'Payment Date', value: formatDateLong(paymentDate) },
    { label: 'Payment Method', value: paymentMethod },
    ...(referenceNumber ? [{ label: 'Reference No.', value: referenceNumber, mono: true }] : []),
    ...(doctorName ? [{ label: 'Attending Doctor', value: formatDoctorName(doctorName) }] : []),
    { label: 'Amount Paid', value: formatMoney(amountPaid, currency), mono: true },
    ...(balanceDue > 0
      ? [{ label: 'Remaining Balance', value: formatMoney(balanceDue, currency), mono: true }]
      : []),
  ];

  return (
    <HygieiaEmailShell
      previewText={`Hygieia e-SOA Payment Receipt (${receiptNumber})`}
      badgeLabel={isPaid ? 'Paid · e-SOA' : 'Partial Payment'}
      badgeTone={isPaid ? 'success' : 'warning'}
      title="Electronic Statement of Account"
      subtitle={`Official payment receipt #${receiptNumber}`}
    >
      <Text style={styles.text}>Dear {patientName},</Text>
      <Text style={styles.text}>
        Thank you for your payment to Hygieia. Below is your electronic Statement of Account
        (e-SOA) summary for your records.
      </Text>

      <SummaryCard heading="Payment Summary" items={summaryItems} />

      {items.length > 0 ? (
        <SummaryCard
          heading="Itemized Charges"
          items={items.map((item) => ({
            label: item.label,
            value: formatMoney(item.amount, currency),
            mono: true,
          }))}
        />
      ) : null}

      <Text style={styles.text}>
        You can review your full billing history and payment records anytime from your Hygieia
        patient portal.
      </Text>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.success }}
          href={billingUrl}
        >
          View Billing History
        </Button>
      </Section>

      <Text style={styles.signOff}>
        Thank you for trusting Hygieia with your care.
        <br />
        Hygieia Billing &amp; Finance
      </Text>
    </HygieiaEmailShell>
  );
};

export const ReferralEmail: React.FC<ReferralEmailProps> = ({
  patientName,
  referringDoctorName,
  referredDoctorName,
  referredDepartment,
  referralType,
  urgency,
  reasonForReferral,
  referralNumber,
  appointmentInstructions,
}) => {
  const displayReferringDoctor = formatDoctorName(referringDoctorName);
  const displayReferredDoctor = formatDoctorName(referredDoctorName);
  const portalUrl = `${getAppBaseUrl()}/patient`;
  const urgencyTone: EmailBadgeTone =
    urgency.toUpperCase() === 'EMERGENCY' || urgency.toUpperCase() === 'STAT'
      ? 'danger'
      : urgency.toUpperCase() === 'URGENT'
        ? 'warning'
        : 'brand';

  const items: EmailSummaryItem[] = [
    { label: 'Referral Number', value: referralNumber, mono: true },
    { label: 'Referred To', value: displayReferredDoctor },
    { label: 'Department', value: referredDepartment },
    { label: 'Referral Type', value: referralType },
    { label: 'Urgency Level', value: urgency },
    { label: 'Reason', value: reasonForReferral },
  ];

  return (
    <HygieiaEmailShell
      previewText={`Medical referral ${referralNumber} from Hygieia`}
      badgeLabel={`Referral · ${urgency}`}
      badgeTone={urgencyTone}
      title="Medical Referral Notification"
      subtitle={`Issued by ${displayReferringDoctor}`}
    >
      <Text style={styles.text}>Dear {patientName},</Text>
      <Text style={styles.text}>
        {displayReferringDoctor} has referred you to a specialist for further evaluation and care.
      </Text>

      <SummaryCard heading="Referral Details" items={items} />

      <Text style={styles.text}>
        {appointmentInstructions ||
          "Please contact the specialist's office to schedule your appointment. They have received your referral information."}
      </Text>

      <Section style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          <strong>Important:</strong> Please bring your referral number ({referralNumber}) when you
          visit the specialist, along with a valid ID, insurance card, and any relevant medical
          records.
        </Text>
      </Section>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.brand }}
          href={portalUrl}
        >
          Schedule Your Appointment
        </Button>
      </Section>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        The Hygieia Care Team
      </Text>
    </HygieiaEmailShell>
  );
};

export const DoctorWelcomeEmail: React.FC<DoctorWelcomeEmailProps> = ({
  doctorName,
  doctorEmail,
  adminName,
  specialization,
  department,
  licenseNumber,
  workSchedule,
}) => {
  const displayDoctorName = formatDoctorName(doctorName);
  const signInUrl = `${getAppBaseUrl()}/sign-in`;

  const formatWorkSchedule = () =>
    workSchedule
      .map((schedule) => {
        const dayName = schedule.day.charAt(0).toUpperCase() + schedule.day.slice(1);
        if (!schedule.start_time || !schedule.close_time) {
          return `${dayName}: Full Day`;
        }
        const startTime12 = convertTo12Hour(schedule.start_time);
        const endTime12 =
          schedule.close_time === '00:00'
            ? '12:00 AM (Next Day)'
            : convertTo12Hour(schedule.close_time);
        return `${dayName}: ${startTime12} - ${endTime12}`;
      })
      .join('\n');

  const items: EmailSummaryItem[] = [
    { label: 'Email', value: doctorEmail },
    { label: 'Specialization', value: specialization },
    { label: 'Department', value: department },
    { label: 'License Number', value: licenseNumber, mono: true },
  ];

  return (
    <HygieiaEmailShell
      previewText="Welcome to Hygieia - Your clinician account is ready"
      badgeLabel="Clinician Onboarding"
      badgeTone="success"
      title="Welcome to Hygieia"
      subtitle={`Your clinician account was created by ${adminName}`}
    >
      <Text style={styles.text}>Dear {displayDoctorName},</Text>
      <Text style={styles.text}>
        Welcome to Hygieia! Your clinician account has been successfully created by{' '}
        <strong>{adminName}</strong>.
      </Text>

      <SummaryCard heading="Your Account Details" items={items} />

      {workSchedule.length > 0 ? (
        <Section style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Work Schedule</Text>
          <Text
            style={{
              color: '#0F172A',
              whiteSpace: 'pre-line',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: '13px',
              lineHeight: '1.6',
              margin: '0',
            }}
          >
            {formatWorkSchedule()}
          </Text>
        </Section>
      ) : null}

      <Section style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          <strong>Important Security Notice:</strong> For your security, passwords are not sent by
          email. Sign in with the temporary password shared securely by your administrator, or set a
          new password immediately using <strong>Forgot Password</strong> on the sign-in page.
        </Text>
      </Section>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.success }}
          href={signInUrl}
        >
          Sign In to Hygieia
        </Button>
      </Section>

      <Text style={styles.text}>
        <strong>Getting Started:</strong>
        <br />
        1. Open the Hygieia sign-in page using the button above
        <br />
        2. Sign in with your email and administrator-shared credentials (or use Forgot Password)
        <br />
        3. Review your profile and shift schedule in the Doctor Shift Cockpit
      </Text>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        The Hygieia Team
        <br />
        Administrator: {adminName}
      </Text>
    </HygieiaEmailShell>
  );
};

export const StaffWelcomeEmail: React.FC<StaffWelcomeEmailProps> = ({
  staffName,
  staffEmail,
  adminName,
  role,
  department,
  licenseNumber,
  phone,
  address,
}) => {
  const signInUrl = `${getAppBaseUrl()}/sign-in`;
  const roleLabel = formatRoleLabel(role);
  const items: EmailSummaryItem[] = [
    { label: 'Email', value: staffEmail },
    { label: 'Role', value: roleLabel },
    ...(department ? [{ label: 'Department', value: department }] : []),
    ...(licenseNumber ? [{ label: 'License Number', value: licenseNumber, mono: true }] : []),
    { label: 'Phone', value: phone },
    { label: 'Address', value: address },
  ];

  return (
    <HygieiaEmailShell
      previewText="Welcome to Hygieia - Your staff account is ready"
      badgeLabel="Staff Onboarding"
      badgeTone="success"
      title="Welcome to Hygieia"
      subtitle={`Your ${roleLabel} account was created by ${adminName}`}
    >
      <Text style={styles.text}>Dear {staffName},</Text>
      <Text style={styles.text}>
        Welcome to Hygieia! Your staff account has been successfully created by{' '}
        <strong>{adminName}</strong>.
      </Text>

      <SummaryCard heading="Your Account Details" items={items} />

      <Section style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          <strong>Important Security Notice:</strong> For your security, passwords are not sent by
          email. Sign in with the temporary password shared securely by your administrator, or set a
          new password immediately using <strong>Forgot Password</strong> on the sign-in page.
        </Text>
      </Section>

      <Section style={styles.buttonWrap}>
        <Button
          style={{ ...styles.button, backgroundColor: CTA_COLORS.success }}
          href={signInUrl}
        >
          Sign In to Hygieia
        </Button>
      </Section>

      <Text style={styles.text}>
        <strong>Getting Started:</strong>
        <br />
        1. Open the Hygieia sign-in page using the button above
        <br />
        2. Sign in with your email and administrator-shared credentials (or use Forgot Password)
        <br />
        3. Explore your role-specific Hygieia workspace
      </Text>

      <Text style={styles.signOff}>
        Best regards,
        <br />
        The Hygieia Team
        <br />
        Administrator: {adminName}
      </Text>
    </HygieiaEmailShell>
  );
};

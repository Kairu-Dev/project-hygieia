import nodemailer from 'nodemailer';
import { CancelledAppointmentEmail, ScheduledAppointmentEmail, AppointmentEmailProps, DoctorWelcomeEmailProps, DoctorWelcomeEmail, StaffWelcomeEmailProps, StaffWelcomeEmail, CompletedAppointmentEmail } from '@/components/email-template';
import { renderAsync } from '@react-email/components';
import React from 'react';
import { ReferralEmail, ReferralEmailProps } from '@/components/email-template';
import { isE2ETestMode } from '@/lib/e2e-mode';
import { logServerError } from '@/lib/logger';

function mockE2EEmailResult(recipient: string) {
  return {
    success: true as const,
    data: {
      messageId: 'e2e-mock-message-id',
      accepted: [recipient],
      response: '250 E2E mock accepted',
    },
  };
}

// Create a transporter using Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER, // Your Gmail address
    pass: process.env.GMAIL_APP_PASSWORD, // Your Gmail app password, not your regular password
  },
});

export async function sendAppointmentEmail(
  to: string,
  emailType: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED',
  appointmentData: AppointmentEmailProps
) {
  try {
    if (isE2ETestMode()) {
      return mockE2EEmailResult(to);
    }

    // Create the email component with React.createElement to avoid TypeScript errors
    let emailComponent;
    let subject;

    switch (emailType) {
      case 'SCHEDULED':
        emailComponent = React.createElement(ScheduledAppointmentEmail, appointmentData);
        subject = 'Your Appointment Has Been Scheduled';
        break;
      case 'CANCELLED':
        emailComponent = React.createElement(CancelledAppointmentEmail, appointmentData);
        subject = 'Your Appointment Has Been Cancelled';
        break;
      case 'COMPLETED':
        emailComponent = React.createElement(CompletedAppointmentEmail, appointmentData);
        subject = 'Appointment Completed - Please Proceed to Payment';
        break;
      default:
        throw new Error('Invalid email type');
    }

    // Render the React component to HTML
    const html = await renderAsync(emailComponent);

    const info = await transporter.sendMail({
      from: '"Hygieia" <' + process.env.GMAIL_USER + '>',
      to: [to],
      subject,
      html,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High'
      }
    });

    return { success: true, data: info };
  } catch (error) {
    logServerError('email.sendAppointmentEmail', error);
    return { success: false, error: 'Failed to send appointment email' };
  }
}

export async function sendReferralEmail(
  patientEmail: string,
  referralData: ReferralEmailProps
) {
  try {
    if (isE2ETestMode()) {
      return mockE2EEmailResult(patientEmail);
    }

    // Create the referral email component
    const emailComponent = React.createElement(ReferralEmail, referralData);

    // Render the React component to HTML
    const html = await renderAsync(emailComponent);

    const info = await transporter.sendMail({
      from: '"Hygieia" <' + process.env.GMAIL_USER + '>',
      to: [patientEmail],
      subject: `Medical Referral - ${referralData.referralNumber}`,
      html,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High'
      }
    });

    return { success: true, data: info };
  } catch (error) {
    logServerError('email.sendReferralEmail', error);
    return { success: false, error: 'Failed to send referral email' };
  }
}

export async function sendDoctorWelcomeEmail(
  to: string,
  doctorData: DoctorWelcomeEmailProps
) {
  try {
    if (isE2ETestMode()) {
      return mockE2EEmailResult(to);
    }

    // Create the email component with React.createElement
    const emailComponent = React.createElement(DoctorWelcomeEmail, doctorData);

    // Render the React component to HTML
    const html = await renderAsync(emailComponent);

    const info = await transporter.sendMail({
      from: '"Hygieia - Admin" <' + process.env.GMAIL_USER + '>',
      to: [to],
      subject: 'Welcome to Hygieia - Your Account Is Ready',
      html,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High'
      }
    });

    return { success: true, data: info };
  } catch (error) {
    logServerError('email.sendDoctorWelcomeEmail', error);
    return { success: false, error: 'Failed to send doctor welcome email' };
  }
}

export async function sendStaffWelcomeEmail(
  to: string,
  staffData: StaffWelcomeEmailProps
) {
  try {
    if (isE2ETestMode()) {
      return mockE2EEmailResult(to);
    }

    // Create the email component with React.createElement
    const emailComponent = React.createElement(StaffWelcomeEmail, staffData);

    // Render the React component to HTML
    const html = await renderAsync(emailComponent);

    const info = await transporter.sendMail({
      from: '"Hygieia - Admin" <' + process.env.GMAIL_USER + '>',
      to: [to],
      subject: 'Welcome to Hygieia - Your Staff Account Is Ready',
      html,
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High'
      }
    });

    return { success: true, data: info };
  } catch (error) {
    logServerError('email.sendStaffWelcomeEmail', error);
    return { success: false, error: 'Failed to send staff welcome email' };
  }
}
import db from '@/lib/db';
import { logServerError } from '@/lib/logger';

/**
 * Gets a single payment record by ID
 * @param id - Payment ID
 * @returns Payment record with related data
 */
export async function getPaymentById(id: string) {
  try {
    const paymentId = parseInt(id);
    
    if (isNaN(paymentId)) {
      return {
        success: false,
        message: "Invalid payment ID",
        status: 400,
        data: null,
      };
    }
    
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: {
        patient: true,
        appointment: true,
        bills: {
          include: {
            service: true, // Include the service relation to get service name
          }
        },
      },
    });
    
    if (!payment) {
      return {
        success: false,
        message: "Payment record not found",
        status: 404,
        data: null,
      };
    }
    
    return { 
      success: true, 
      data: payment, 
      status: 200 
    };
  } catch (error) {
    logServerError("services.paymentFetch.getPaymentById", error);
    return { 
      success: false, 
      message: "Internal Server Error", 
      status: 500 
    };
  }
}

/**
 * Gets a payment record by appointment ID
 * @param appointmentId - Appointment ID
 * @returns Payment record with related data
 */
export async function getPaymentByAppointmentId(appointmentId: string) {
  try {
    const appId = parseInt(appointmentId);
    
    if (isNaN(appId)) {
      return {
        success: false,
        message: "Invalid appointment ID",
        status: 400,
        data: null,
      };
    }
    
    const payment = await db.payment.findUnique({
      where: { appointment_id: appId },
      include: {
        patient: true,
        appointment: true,
        bills: {
          include: {
            service: true, // Include the service relation to get service name
          }
        },
      },
    });
    
    if (!payment) {
      return {
        success: false,
        message: "Payment record not found for this appointment",
        status: 404,
        data: null,
      };
    }
    
    return { 
      success: true, 
      data: payment, 
      status: 200 
    };
  } catch (error) {
    logServerError("services.paymentFetch.getPaymentByAppointmentId", error);
    return { 
      success: false, 
      message: "Internal Server Error", 
      status: 500 
    };
  }
}
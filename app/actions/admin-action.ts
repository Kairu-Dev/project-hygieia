"use server";

import { isAuthorizationError, requireRole } from "@/lib/auth-guard";
import db from "@/lib/db";
import {
  sendDoctorWelcomeEmail,
  sendStaffWelcomeEmail,
} from "@/lib/email-service";
import { logServerError } from "@/lib/logger";
import {
  DoctorSchema,
  ServicesSchema,
  StaffSchema,
  WorkingDaysSchema,
} from "@/lib/validation";
import { generateRandomColor } from "@/utils";
import { clerkClient } from "@clerk/nextjs/server";

export async function createNewDoctor(data: unknown) {
  try {
    await requireRole(["admin"]);

    const values = DoctorSchema.safeParse(data);
    const workingDaysValues = WorkingDaysSchema.safeParse(
      (data as { work_schedule?: unknown })?.work_schedule
    );

    if (!values.success || !workingDaysValues.success) {
      return {
        success: false,
        errors: true,
        message: "Provide all Required Information",
      };
    }

    const validatedValues = values.data;
    const workingDayData = workingDaysValues.data;

    const client = await clerkClient();
    const user = await client.users.createUser({
      emailAddress: [validatedValues.email],
      password: validatedValues.password,
      firstName: validatedValues.name.split(" ")[0],
      lastName: validatedValues.name.split(" ")[1],
      publicMetadata: { role: "doctor" },
    });

    const { password: _password, ...doctorFields } = validatedValues;
    void _password;

    const doctor = await db.doctor.create({
      data: {
        ...doctorFields,
        id: user.id,
      },
    });

    await Promise.all(
      (workingDayData ?? []).map((el) =>
        db.workingDays.create({
          data: { ...el, doctor_id: doctor.id },
        })
      )
    );

    return {
      success: true,
      message: "Doctor has been added successfully",
      error: false,
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { error: true, success: false, message: error.message };
    }

    logServerError("actions.admin.createNewDoctor", error);
    return { error: true, success: false, message: "Something went wrong" };
  }
}

export async function createNewStaff(data: unknown) {
  try {
    const authCtx = await requireRole(["admin"]);

    const values = StaffSchema.safeParse(data);
    if (!values.success) {
      return {
        success: false,
        errors: true,
        message: "Please provide all required info",
      };
    }

    const validatedValues = values.data;
    const plainPassword = validatedValues.password;

    try {
      const client = await clerkClient();
      const user = await client.users.createUser({
        emailAddress: [validatedValues.email],
        password: validatedValues.password,
        firstName: validatedValues.name.split(" ")[0],
        lastName: validatedValues.name.split(" ")[1],
        publicMetadata: { role: validatedValues.role.toLowerCase() },
      });

      await db.staff.create({
        data: {
          name: validatedValues.name,
          phone: validatedValues.phone,
          email: validatedValues.email,
          address: validatedValues.address,
          role: validatedValues.role,
          license_number: validatedValues.license_number,
          department: validatedValues.department,
          colorCode: generateRandomColor(),
          id: user.id,
          status: "ACTIVE",
        },
      });

      const currentUser = await client.users.getUser(authCtx.userId);
      let adminName = "System Administrator";
      if (currentUser.firstName || currentUser.lastName) {
        adminName = `${currentUser.firstName || ""} ${currentUser.lastName || ""}`.trim();
      } else if (currentUser.fullName) {
        adminName = currentUser.fullName;
      }

      try {
        await sendWelcomeStaffEmailAction(validatedValues.email, {
          staffName: validatedValues.name,
          staffEmail: validatedValues.email,
          password: plainPassword || "",
          adminName,
          role: validatedValues.role,
          department: validatedValues.department || "",
          licenseNumber: validatedValues.license_number || "",
          phone: validatedValues.phone,
          address: validatedValues.address,
        });
      } catch (emailError) {
        logServerError("actions.admin.createNewStaff.email", emailError);
      }

      return {
        success: true,
        message: "Staff added successfully",
        error: false,
      };
    } catch (error) {
      logServerError("actions.admin.createNewStaff.clerk", error);
      return {
        error: true,
        success: false,
        message:
          "Failed to create user in authentication system. Check if User is Already Registered as a Staff in Clerk. No Duplicate Emails Allowed",
      };
    }
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { error: true, success: false, message: error.message };
    }

    logServerError("actions.admin.createNewStaff", error);
    return { error: true, success: false, message: "Something went wrong" };
  }
}

export async function addNewService(data: unknown) {
  try {
    await requireRole(["admin"]);

    const isValidData = ServicesSchema.safeParse(data);
    if (!isValidData.success) {
      return { success: false, error: true, msg: "Invalid service data" };
    }

    const validatedData = isValidData.data;

    await db.services.create({
      data: {
        ...validatedData,
        price: Number(validatedData.price),
      },
    });

    return {
      success: true,
      error: false,
      msg: "Service added successfully",
    };
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: true, msg: error.message };
    }

    logServerError("actions.admin.addNewService", error);
    return { success: false, error: true, msg: "Internal Server Error" };
  }
}

export async function sendWelcomeDoctorEmailAction(
  email: string,
  doctorData: {
    doctorName: string;
    doctorEmail: string;
    password: string;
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
) {
  try {
    await requireRole(["admin"]);
    return await sendDoctorWelcomeEmail(email, doctorData);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }

    logServerError("actions.admin.sendWelcomeDoctorEmail", error);
    return { success: false, error: "Failed to send welcome email" };
  }
}

export async function sendWelcomeStaffEmailAction(
  email: string,
  staffData: {
    staffName: string;
    staffEmail: string;
    password: string;
    adminName: string;
    role: string;
    department?: string;
    licenseNumber?: string;
    phone: string;
    address: string;
  }
) {
  try {
    await requireRole(["admin"]);
    return await sendStaffWelcomeEmail(email, staffData);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { success: false, error: error.message };
    }

    logServerError("actions.admin.sendWelcomeStaffEmail", error);
    return { success: false, error: "Failed to send welcome email" };
  }
}

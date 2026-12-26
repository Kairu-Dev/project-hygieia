
"use client";
import React from 'react';
import { useAuth } from '@clerk/nextjs';
import ReferralManager from '@/components/ReferralManager';

export default function ReferralManagementPage() {
  // Get current doctor's ID directly from Clerk
  const { userId } = useAuth();
  
  // The Doctor ID in your schema is the same as the Clerk userId
  const doctorId = userId;

  return (
    <div className="mx-auto max-w-7xl">
      {doctorId ? (
        <ReferralManager doctorId={doctorId} />
      ) : (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            Loading user information...
          </p>
        </div>
      )}
    </div>
  );
}
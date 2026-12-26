import React from 'react'
import { Patient } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import Image from "next/image";
import { calculateAge } from '@/utils';
import { Calendar, Home, Mail, Phone } from 'lucide-react';
import { format } from 'date-fns';

export const PatientDetailsCard = ({ data }: { data: Patient }) => { 
  return (
    <Card className="w-full shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Patient Details</CardTitle>
        <div className="mt-2 flex items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border">
            <Image
              src={data.img || "/user.jpg"}
              alt={data?.first_name}
              width={64}
              height={64}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-foreground">
              {data?.first_name} {data?.last_name}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {data?.email}
            </p>
            <p className="text-xs capitalize text-muted-foreground">
              {data?.gender?.toLowerCase()} · {calculateAge(data?.date_of_birth)}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3.5 border-t border-border pt-4">
        <div className="flex items-start gap-3">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-xs text-muted-foreground">Date of Birth</p>
            <p className="font-clinical text-sm font-medium text-foreground">
              {format(new Date(data?.date_of_birth), "MMM dd, yyyy")}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-xs text-muted-foreground">Phone Number</p>
            <p className="font-clinical text-sm font-medium text-foreground">{data?.phone}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="break-all text-sm font-medium text-foreground">{data?.email}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Home className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-xs text-muted-foreground">Address</p>
            <p className="text-sm font-medium text-foreground">{data?.address}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Home className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-xs text-muted-foreground">Active Conditions</p>
            <p className="text-sm font-medium text-foreground">
              {data?.medical_conditions || "None reported"}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Home className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-xs text-muted-foreground">Allergies</p>
            <p className="text-sm font-medium text-foreground">
              {data?.allergies || "None reported"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
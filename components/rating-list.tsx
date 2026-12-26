import React from 'react';
import { MessageSquare, Star } from 'lucide-react';
/* eslint-disable */

export const RatingList = ({ data }: { data: any[] }) => {
  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          Patient Reviews
        </h2>
      </div>

      <div className="space-y-3 p-4">
        {data?.map((rate) => (
          <div
            key={rate?.id}
            className="rounded-md border border-border bg-surface-subtle p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">
                  {rate?.patient?.first_name} {rate?.patient?.last_name}
                </p>
                <span className="font-clinical text-xs text-muted-foreground">
                  {new Date(rate?.created_at).toLocaleDateString()}
                </span>
              </div>

              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-0.5" aria-label={`Rated ${rate.rating} out of 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className={`h-4 w-4 ${
                        index < rate.rating
                          ? "fill-status-warning text-status-warning"
                          : "text-muted-foreground/40"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="font-clinical text-xs font-medium text-foreground">
                  {Number(rate.rating).toFixed(1)}
                </span>
              </div>
            </div>
            {rate?.comment && (
              <p className="mt-2 break-words text-sm text-muted-foreground">
                {rate.comment}
              </p>
            )}
          </div>
        ))}

        {data?.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center text-muted-foreground">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
            <p className="text-sm">No reviews yet</p>
          </div>
        )}
      </div>
    </div>
  );
};
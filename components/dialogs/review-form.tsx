"use client";

import { useAuth } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";

import { useRouter } from "next/navigation";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Plus, Star } from "lucide-react";
import { Button } from "../ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";

import { Textarea } from "../ui/textarea";
import { createReview } from "@/app/actions/general";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
 /* eslint-disable */

// Custom Primogem component to match the RatingList aesthetic
const GenshinPrimogem = (props: { filled: boolean }) => {
  const { filled } = props;
  return (
    <svg 
      width="30" 
      height="30" 
      viewBox="0 0 24 24" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className="inline-block"
    >
      <path 
        d="M12 2L15.5 8.5L22 9.5L17 14.5L18.5 21L12 18L5.5 21L7 14.5L2 9.5L8.5 8.5L12 2Z" 
        fill={filled ? "#00c2b8" : "transparent"} 
        stroke={filled ? "#00c2b8" : "#6b7280"} 
        strokeWidth="1.5"
      />
    </svg>
  );
};

const reviewSchema = z.object({
    patient_id: z.string().optional(),
    staff_id: z.string(),
    rating: z.number({ error: "Please select a rating from 1 to 5" }).min(1, "Please select a rating from 1 to 5").max(5),
    comment: z
      .string({ error: "Please enter your review comment" })
      .min(1, "Review must be at least 1 character long")
      .max(500, "Review must not exceed 500 characters"),
  });

export type ReviewFormValues = z.infer<typeof reviewSchema>

export const ReviewForm = ({ staffId }: {staffId: string }) => {

    const router = useRouter()
    const user = useAuth()
    const [loading, setLoading] = useState(false)
    const [open, setOpen] = useState(false)
    

    const form = useForm<ReviewFormValues>({
        resolver: zodResolver(reviewSchema),
        defaultValues:{
            patient_id: user?.userId ?? "",
            staff_id: staffId,
            rating: 1,
            comment: "",
        },
    });

    const handleSubmit = async (values: ReviewFormValues) => {
        try {
          setLoading(true);
          const response = await createReview({
            ...values,
            patient_id: user?.userId ?? values.patient_id,
          });
    
          if (response.success) {
            toast.success(response.message);
            form.reset({
              patient_id: user?.userId ?? "",
              staff_id: staffId,
              rating: 1,
              comment: "",
            });
            setOpen(false);
            router.refresh();
          } else {
            toast.error(response.message);
          }
        } catch {
          toast.error("Failed to create review");
        } finally {
          setLoading(false);
        }
      };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Add New Review
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Add New Review</DialogTitle>
                    <DialogDescription>
                        Please share feedback on your experience with this clinician.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
                    <FormField
                    control={form.control}
                    name="rating"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Rating</FormLabel>
                            <FormControl>
                                 <div className="flex items-center gap-2">
                                     {[1, 2, 3, 4, 5].map((value) => (
                                         <button
                                         key={value}
                                         type="button"
                                         aria-label={`Rate ${value} out of 5`}
                                         onClick={() => field.onChange(value)}
                                         className="rounded-sm p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                         >
                                         <Star
                                         className={cn(
                                             "h-7 w-7 transition-colors",
                                             value <= field.value
                                               ? "fill-status-warning text-status-warning"
                                               : "text-muted-foreground/40"
                                         )}
                                         />
                                         </button>
                                     ))}
                                </div>
                            </FormControl>
                            <FormDescription>Please rate the staff based on your experience.</FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                    />

                    <FormField
                    control={form.control}
                    name="comment"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Comment</FormLabel>
                            <FormControl>
                                <Textarea
                                placeholder="Write your review here..."
                                {...field}
                                />
                            </FormControl>
                            <FormDescription>
                                Please write a detailed review of your experience.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                    />

                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? "Submitting..." : "Submit"}
                    </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
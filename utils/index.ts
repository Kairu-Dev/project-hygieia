export function formatNumber(amount: number): string {
    return amount?.toLocaleString("en-US", {
      maximumFractionDigits: 0,
    });
  }

  export function formatPesos(amount: number): string {
    return amount?.toLocaleString("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  
  export function getInitials(name: string): string {
    const words = name.trim().split(" ");
  
    const firstTwoWords = words.slice(0, 2);
  
    const initials = firstTwoWords.map((word) => word.charAt(0).toUpperCase());
  
    return initials.join("");
  }
  
  export function formatDateTime(isoDate: string): string {
    const date = new Date(isoDate);
    
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      timeZone: "Asia/Manila",
    };
  
    return date.toLocaleString("en-US", options);
  }
  
  export function calculateAge(dob: Date): string {
    const today = new Date();
    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();
  
    if (months < 0) {
      years--;
      months += 12;
    }
  
    if (months === 0 && today.getDate() < dob.getDate()) {
      years--;
      months = 11;
    }
  
    if (years === 0) {
      return `${months} months old`;
    }
  
    let ageString = `${years} years`;
  
    if (months > 0) {
      ageString += ` ${months} months`;
    }
  
    return ageString + " old";
  }
  
  export const daysOfWeek = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  
  export function generateRandomColor(): string {
    let hexColor = "";
    do {
      const randomInt = Math.floor(Math.random() * 16777216);
  
      hexColor = `#${randomInt.toString(16).padStart(6, "0")}`;
    } while (
      hexColor.toLowerCase() === "#ffffff" ||
      hexColor.toLowerCase() === "#000000"
    ); // Ensure it’s not white or black
    return hexColor;
  }
  
  function formatTime(hour: number, minute: number): string {
    const period = hour >= 12 ? "PM" : "AM";
    const adjustedHour = hour % 12 || 12;
    const formattedMinute = minute.toString().padStart(2, "0");
    return `${adjustedHour}:${formattedMinute} ${period}`;
  }
  
  export function generateTimes(
    start_hour: number,
    close_hour: number,
    interval_in_minutes: number
  ) {
    const times = [];
    const startHour = start_hour;
    const endHour = close_hour;
    const intervalMinutes = interval_in_minutes;
  
    for (let hour = startHour; hour <= endHour; hour++) {
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        if (hour === endHour && minute > 0) break;
        const formattedTime = formatTime(hour, minute);
        times.push({ label: formattedTime, value: formattedTime });
      }
    }
  
    return times;
  }
  
  export const calculateBMI = (weight: number, height: number) => {
    if (
      !Number.isFinite(weight) ||
      !Number.isFinite(height) ||
      weight <= 0 ||
      height <= 0
    ) {
      return {
        bmi: 0,
        status: "Invalid",
        colorCode: "#94A3B8",
      };
    }

    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);
  
    let status: string;
    let colorCode: string;
  
    if (bmi < 18.5) {
      status = "Underweight";
      colorCode = "#1E90FF";
    } else if (bmi >= 18.5 && bmi <= 24.9) {
      status = "Normal";
      colorCode = "#1E90FF";
    } else if (bmi >= 25 && bmi <= 29.9) {
      status = "Overweight";
      colorCode = "#FF9800";
    } else {
      status = "Obesity";
      colorCode = "#FF5722";
    }
  
    return {
      bmi: parseFloat(bmi.toFixed(2)),
      status,
      colorCode,
    };
  };
  
  type DiscountInput = {
    amount: number;
    discount?: number;
    discountPercentage?: number;
  };
  
  export function calculateDiscount({
    amount,
    discount,
    discountPercentage,
  }: DiscountInput): {
    finalAmount: number;
    discountPercentage?: number;
    discountAmount?: number;
  } {
    if (discount != null && discountPercentage != null) {
      throw new Error(
        "Provide either discount amount or discount percentage, not both."
      );
    }
  
    if (discount != null) {
      const discountPercent = amount > 0 ? (discount / amount) * 100 : 0;
      return {
        finalAmount: Math.max(0, amount - discount),
        discountPercentage: discountPercent,
        discountAmount: discount,
      };
    } else if (discountPercentage != null) {
      const discountAmount = amount > 0 ? (discountPercentage / 100) * amount : 0;
      return {
        finalAmount: Math.max(0, amount - discountAmount),
        discountPercentage,
        discountAmount,
      };
    } else {
      throw new Error(
        "Please provide either a discount amount or a discount percentage."
      );
    }
  }
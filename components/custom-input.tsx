import React, { useEffect, useState } from 'react'
import { Control, FieldPath, FieldValues } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import PhoneInput from 'react-phone-number-input'
import { E164Number } from 'libphonenumber-js'
import 'react-phone-number-input/style.css';



import { Switch } from './ui/switch';

/* eslint-disable */

interface CustomProps<TFieldValues extends FieldValues = FieldValues, TTransformedValues = TFieldValues> {
  type: "input" | "select" | "checkbox" | "switch" | "radio" | "textarea" | "phone_input";
  control: Control<TFieldValues, unknown, TTransformedValues>;
  name: FieldPath<TFieldValues>;
  label?: string;
  placeholder?: string;
  inputType?: "text" | "email" | "password" | "date";
  selectList?: { label: string; value: string }[];
  defaultValue?: string;
  disabled?: boolean;
}

const RenderInput = <TFieldValues extends FieldValues = FieldValues, TTransformedValues = TFieldValues>({ field, props }: {field: any; props: CustomProps<TFieldValues, TTransformedValues>}) => {
  switch (props.type) {
    case "input":
        return (
            <FormControl>
                <Input
                type={props.inputType}
                placeholder={props.placeholder}
                disabled={props.disabled}
                {...field}
                value={field.value ?? ""}
                />
            </FormControl>
        );

    case "phone_input":
      return (
        <FormControl>
          <PhoneInput
            defaultCountry="US"
            placeholder={props.placeholder}
            international
            withCountryCallingCode
            disabled={props.disabled}
            value={field.value as E164Number | undefined}
            onChange={field.onChange}
            className="input-phone"
          />
        </FormControl>
      );

    case "select":
      return (
        <Select onValueChange={field.onChange} value={field?.value} disabled={props.disabled}>
          <FormControl>
            <SelectTrigger>
              <SelectValue placeholder={props.placeholder} />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            {props.selectList?.map((i, id) => (
              <SelectItem key={id} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case "checkbox":
      return (
        <div className="mb-3 flex items-start gap-3">
          <Checkbox
            id={props.name}
            className="mt-0.5"
            checked={Boolean(field.value)}
            onCheckedChange={(checked) => field.onChange(checked === true)}
            disabled={props.disabled}
          />
          <div className="grid gap-1 leading-normal">
            <label
              htmlFor={props.name}
              className="checkbox-label cursor-pointer text-sm font-medium leading-normal text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              {props.label}
            </label>
            <p className="text-xs text-muted-foreground">{props.placeholder}</p>
          </div>
        </div>
      );

    case "switch":
      return (
        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card p-3">
          <div className="grid gap-0.5">
            <Label htmlFor={props.name} className="cursor-pointer text-sm font-medium text-foreground">
              {props.label}
            </Label>
            {props.placeholder && (
              <p className="text-xs text-muted-foreground">{props.placeholder}</p>
            )}
          </div>
          <Switch
            id={props.name}
            checked={Boolean(field.value)}
            onCheckedChange={(checked) => field.onChange(checked === true)}
            disabled={props.disabled}
          />
        </div>
      );

    case "radio":
      return (
        <div className="w-full">
          <FormLabel className="mb-2 block text-sm font-medium text-foreground">{props.label}</FormLabel>
          <RadioGroup
            value={field.value ?? props.defaultValue}
            onValueChange={field.onChange}
            disabled={props.disabled}
            className="flex gap-3"
          >
            {props?.selectList?.map((i, id) => (
              <div className="flex w-full items-center" key={id}>
                <RadioGroupItem
                  value={i.value}
                  id={i.value}
                  className="peer sr-only"
                />
                <Label
                  htmlFor={i.value}
                  className="flex flex-1 cursor-pointer items-center justify-center rounded-md border border-input bg-background p-3 text-sm font-medium text-foreground transition-colors hover:bg-muted peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 peer-data-[state=checked]:text-primary"
                >
                  {i.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      );
  
  case "textarea":
    return (
      <FormControl>
        <Textarea
          placeholder={props.placeholder}
          disabled={props.disabled}
          {...field}
        />
      </FormControl>
    );
}
};

export const CustomInput = <TFieldValues extends FieldValues = FieldValues, TTransformedValues = TFieldValues>( props: CustomProps<TFieldValues, TTransformedValues> ) => {
  const { name, label, control, type } = props;
  
  return (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem className="w-full">
                {type !== "radio" && type !== "checkbox" && type !== "switch" && (
                    <FormLabel>{label}</FormLabel>
                )}
                <RenderInput field={field} props={props} />
                <FormMessage />
            </FormItem>
        )}
    />
  );
};

type Day = {
  day: string;
  start_time?: string;
  close_time?: string;
  isActive?: boolean;
};

interface SwitchProps {
  data: { label: string; value: string }[];
  setWorkSchedule: React.Dispatch<React.SetStateAction<Day[]>>;
}

export const SwitchInput = ({ data, setWorkSchedule }: SwitchProps) => {
  // Initialize with all days
  const [days, setDays] = useState<{ [key: string]: Day }>({});

  // Initialize days on component mount
  useEffect(() => {
    const initialDays: { [key: string]: Day } = {};
    data.forEach(item => {
      initialDays[item.value] = { 
        day: item.value, 
        isActive: false,
        start_time: "09:00",
        close_time: "17:00"
      };
    });
    setDays(initialDays);
    
    // Only include active days in the workSchedule (which should be none initially)
    setWorkSchedule([]);
  }, [data, setWorkSchedule]);

  const toggleDay = (day: string, isActive: boolean) => {
    setDays(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        isActive
      }
    }));

    setWorkSchedule(prevSchedule => {
      // If toggling on, add to schedule
      if (isActive) {
        const existingDay = prevSchedule.find(d => d.day === day);
        if (existingDay) {
          return prevSchedule.map(d => 
            d.day === day ? { ...d, isActive: true } : d
          );
        } else {
          return [
            ...prevSchedule,
            { 
              day, 
              isActive: true,
              start_time: "09:00", 
              close_time: "17:00" 
            }
          ];
        }
      } 
      // If toggling off, remove from schedule
      else {
        return prevSchedule.filter(d => d.day !== day);
      }
    });
  };

  const updateTime = (day: string, field: "start_time" | "close_time", value: string) => {
    setDays(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));

    setWorkSchedule(prevSchedule => {
      return prevSchedule.map(d => 
        d.day === day ? { ...d, [field]: value } : d
      );
    });
  };

  return (
    <div className="space-y-1 mt-2">
      {data?.map((el, id) => {
        const dayData = days[el.value] || { day: el.value, isActive: false };
        
        return (
          <div
            key={id}
            className="flex w-full flex-wrap items-center gap-3 rounded-md border-t border-border px-1 py-3 transition-colors hover:bg-muted/40"
          >
            <Switch
              id={el.value}
              checked={dayData.isActive}
              onCheckedChange={(checked) => toggleDay(el.value, checked)}
            />
            <Label htmlFor={el.value} className="w-24 capitalize text-foreground">
              {el.value}
            </Label>

            {!dayData.isActive && (
              <span className="text-xs italic text-muted-foreground">
                Not working on this day
              </span>
            )}

            {dayData.isActive && (
              <div className="flex items-center gap-2">
                <Input
                  name={`${el.value}.start_time`}
                  type="time"
                  value={dayData.start_time || "09:00"}
                  onChange={(e) => updateTime(el.value, "start_time", e.target.value)}
                  className="font-clinical w-32"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  name={`${el.value}.close_time`}
                  type="time"
                  value={dayData.close_time || "17:00"}
                  onChange={(e) => updateTime(el.value, "close_time", e.target.value)}
                  className="font-clinical w-32"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
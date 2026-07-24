import { z } from "zod"

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

export type LoginFormData = z.infer<typeof loginSchema>

const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .min(6, "Password must be at least 6 characters")

const confirmPasswordSchema = z
  .string()
  .min(1, "Please confirm your password")

const agreeTermsSchema = z.literal(true, {
  error: "You must agree to the Terms and Privacy Policy",
})

export const customerRegisterSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),
    phone: z
      .string()
      .min(1, "Phone number is required")
      .regex(/^\+?[1-9]\d{9,14}$/, "Please enter a valid phone number"),
    password: passwordSchema,
    confirmPassword: confirmPasswordSchema,
    agreeTerms: agreeTermsSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  })

export const clientRegisterSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),
    phone: z
      .string()
      .min(1, "Phone number is required")
      .regex(/^\+?[1-9]\d{9,14}$/, "Please enter a valid phone number"),
    password: passwordSchema,
    confirmPassword: confirmPasswordSchema,
    companyName: z
      .string()
      .min(1, "Company name is required"),
    agreeTerms: agreeTermsSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  })

export const fsoRegisterSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),
    phone: z
      .string()
      .min(1, "Phone number is required")
      .regex(/^\+?[1-9]\d{9,14}$/, "Please enter a valid phone number"),
    password: passwordSchema,
    confirmPassword: confirmPasswordSchema,
    employeeId: z.string().optional(),
    skills: z.string().optional(),
    preferredArea: z.string().optional(),
    agreeTerms: agreeTermsSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  })

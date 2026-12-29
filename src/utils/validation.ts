import { z } from 'zod';

/**
 * Preserved exact regex from legacy `login_screen.dart` and `signup_screen.dart`.
 */
export const LEGACY_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const loginSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: 'Please enter your email address',
    })
    .refine((val) => LEGACY_EMAIL_REGEX.test(val), {
      message: 'Please enter a valid email address',
    }),
  password: z.string().min(1, 'Please enter your password'),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .transform((val) => val.trim())
      .refine((val) => val.length > 0, {
        message: 'Please enter your full name',
      })
      .refine((val) => val.length >= 2, {
        message: 'Full name must be at least 2 characters',
      }),
    email: z
      .string()
      .transform((val) => val.trim())
      .refine((val) => val.length > 0, {
        message: 'Please enter your email address',
      })
      .refine((val) => LEGACY_EMAIL_REGEX.test(val), {
        message: 'Please enter a valid email address',
      }),
    password: z
      .string()
      .min(1, 'Please enter a password')
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    agreeToTerms: z.boolean().refine((val) => val === true, {
      message: 'Please accept the Terms & Conditions to proceed',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: 'Please enter your email address',
    })
    .refine((val) => LEGACY_EMAIL_REGEX.test(val), {
      message: 'Please enter a valid email address',
    }),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const editProfileSchema = z.object({
  fullName: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: 'Please enter your full name',
    })
    .refine((val) => val.length >= 2, {
      message: 'Full name must be at least 2 characters',
    }),
  email: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: 'Please enter your email address',
    })
    .refine((val) => LEGACY_EMAIL_REGEX.test(val), {
      message: 'Please enter a valid email address',
    }),
  homeCity: z.string().optional(),
  bio: z.string().max(180, 'Bio must stay under 180 characters').optional(),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export const createReviewSchema = z.object({
  rating: z.number().min(1, 'Select a star rating').max(5),
  title: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length >= 3, {
      message: 'Add a short headline (at least 3 characters)',
    }),
  comment: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length >= 8, {
      message: 'Share a bit more detail (at least 8 characters)',
    }),
});

export type CreateReviewFormValues = z.infer<typeof createReviewSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Please enter your current password'),
    newPassword: z
      .string()
      .min(1, 'Please enter a new password')
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

import { z } from 'zod';

const normalizedEmail = z
  .string({ required_error: 'El email es obligatorio' })
  .trim()
  .email('El email no tiene un formato válido')
  .transform((email) => email.toLowerCase());

const password = z
  .string({ required_error: 'La contraseña es obligatoria' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres');

const requiredText = (field) => z
  .string({ required_error: `${field} es obligatorio` })
  .trim()
  .min(1, `${field} no puede estar vacío`);

const addressSchema = z.object({
  street: requiredText('La calle'),
  number: requiredText('El número'),
  postal: requiredText('El código postal'),
  city: requiredText('La ciudad'),
  province: requiredText('La provincia')
});

export const registerSchema = z.object({
  body: z.object({
    email: normalizedEmail,
    password
  })
});

export const validationSchema = z.object({
  body: z.object({
    code: z
      .string({ required_error: 'El código es obligatorio' })
      .regex(/^\d{6}$/, 'El código debe tener exactamente 6 dígitos')
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: normalizedEmail,
    password: z.string({ required_error: 'La contraseña es obligatoria' }).min(1, 'La contraseña es obligatoria')
  })
});

export const personalDataSchema = z.object({
  body: z.object({
    name: requiredText('El nombre'),
    lastName: requiredText('Los apellidos'),
    nif: requiredText('El NIF').transform((value) => value.toUpperCase()),
    address: addressSchema.optional()
  })
});

const companyAddressSchema = addressSchema;

export const companyDataSchema = z.object({
  body: z.discriminatedUnion('isFreelance', [
    z.object({
      isFreelance: z.literal(true),
      address: companyAddressSchema.optional()
    }),
    z.object({
      isFreelance: z.literal(false),
      name: requiredText('El nombre de la compañía'),
      cif: requiredText('El CIF').transform((value) => value.toUpperCase()),
      address: companyAddressSchema
    })
  ])
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: requiredText('El refresh token')
  })
});

export const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().trim().optional()
  }).optional().default({})
});

export const deleteUserSchema = z.object({
  query: z.object({
    soft: z
      .enum(['true', 'false'])
      .optional()
      .default('true')
      .transform((value) => value === 'true')
  })
});

export const changePasswordSchema = z.object({
  body: z
    .object({
      currentPassword: password,
      newPassword: password
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'La nueva contraseña debe ser diferente de la actual',
      path: ['newPassword']
    })
});

export const inviteSchema = z.object({
  body: z.object({
    email: normalizedEmail,
    password: password.optional(),
    name: requiredText('El nombre'),
    lastName: requiredText('Los apellidos'),
    nif: requiredText('El NIF').transform((value) => value.toUpperCase()),
    address: addressSchema.optional()
  })
});

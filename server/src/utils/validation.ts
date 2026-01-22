import { Request, Response, NextFunction } from 'express';

interface ValidationRule {
  field: string;
  type: 'string' | 'email' | 'number' | 'boolean';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  custom?: (value: any) => boolean;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export const validateRequest = (rules: ValidationRule[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];
    const body = req.body;

    for (const rule of rules) {
      const value = body[rule.field];
      const fieldName = rule.field.charAt(0).toUpperCase() + rule.field.slice(1);

      // Check required fields
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${fieldName} is required`);
        continue;
      }

      // Skip validation if field is not required and empty
      if (!rule.required && (value === undefined || value === null || value === '')) {
        continue;
      }

      // Type validation
      switch (rule.type) {
        case 'string':
          if (typeof value !== 'string') {
            errors.push(`${fieldName} must be a string`);
            continue;
          }
          if (rule.minLength && value.length < rule.minLength) {
            errors.push(`${fieldName} must be at least ${rule.minLength} characters long`);
          }
          if (rule.maxLength && value.length > rule.maxLength) {
            errors.push(`${fieldName} cannot exceed ${rule.maxLength} characters`);
          }
          break;

        case 'email':
          if (typeof value !== 'string') {
            errors.push(`${fieldName} must be a string`);
            continue;
          }
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            errors.push(`${fieldName} must be a valid email address`);
          }
          break;

        case 'number':
          if (typeof value !== 'number' && isNaN(Number(value))) {
            errors.push(`${fieldName} must be a number`);
          }
          break;

        case 'boolean':
          if (typeof value !== 'boolean' && value !== 'true' && value !== 'false') {
            errors.push(`${fieldName} must be a boolean`);
          }
          break;
      }

      // Custom validation
      if (rule.custom && !rule.custom(value)) {
        errors.push(`${fieldName} failed custom validation`);
      }
    }

    if (errors.length > 0) {
      res.status(400).json({
        error: 'Validation failed',
        message: 'Please check your input data',
        details: errors
      });
      return;
    }

    next();
  };
};

// Predefined validation rules
export const authValidation = {
  register: validateRequest([
    { field: 'name', type: 'string', required: true, minLength: 2, maxLength: 50 },
    { field: 'email', type: 'email', required: true },
    { field: 'password', type: 'string', required: true, minLength: 6 }
  ]),

  login: validateRequest([
    { field: 'email', type: 'email', required: true },
    { field: 'password', type: 'string', required: true }
  ])
};

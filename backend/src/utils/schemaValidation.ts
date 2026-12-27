import { Schema } from 'mongoose';

type ValidationDocument = Record<string, any> & {
  isNew: boolean;
  get?: (path: string) => any;
};

export function requireFieldsForNewDocuments(schema: Schema<any>, fields: string[]): void {
  schema.pre<ValidationDocument>('validate', async function () {
    if (!this.isNew) {
      return;
    }

    for (const field of fields) {
      const value = this.get ? this.get(field) : this[field];
      if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
        throw new Error(`${field} is required`);
      }
    }
  });
}

export function enforceEnumForNewDocuments(
  schema: Schema<any>,
  field: string,
  allowedValues: string[]
): void {
  schema.pre<ValidationDocument>('validate', async function () {
    if (!this.isNew) {
      return;
    }

    const value = this.get ? this.get(field) : this[field];
    if (value !== undefined && value !== null && !allowedValues.includes(String(value))) {
      throw new Error(`${field} must be one of: ${allowedValues.join(', ')}`);
    }
  });
}

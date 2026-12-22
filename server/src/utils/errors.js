// An error that is safe to show to the user.
export class AppError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // Optional: { fieldName: message }
  }
}

// Messages raised by the SQL functions in supabase/schema.sql.
const SQL_MESSAGES = {
  CUSTOMER_NOT_FOUND: [404, 'Customer not found. They may have been deleted.'],
  PAYMENT_NOT_FOUND: [404, 'Payment not found. It may already be undone.'],
  NOT_LATEST_PAYMENT: [409, "Only a customer's latest payment can be undone."],
  CLAIM_NOT_FOUND: [404, 'This payment message was not found.'],
  CLAIM_REJECTED: [409, 'This payment message was already rejected.'],
  DUE_DATE_CHANGED: [
    409,
    'The due date was edited after this payment, so it cannot be undone.',
  ],
};

// Returns data from a Supabase result, or throws a clean error.
export function unwrap({ data, error }) {
  if (!error) return data;

  if (error.code === 'PGRST116') throw new AppError(404, 'Record not found.');
  if (SQL_MESSAGES[error.message]) throw new AppError(...SQL_MESSAGES[error.message]);
  if (error.code === '23505') throw new AppError(409, 'This record already exists.');
  if (error.code === '23503') throw new AppError(409, 'A linked record does not exist.');
  if (error.code === '23514') throw new AppError(400, 'One of the values is not allowed.');

  // A table or column is missing: a newer SQL file has not been run yet.
  if (['PGRST202', 'PGRST204', 'PGRST205', '42703', '42P01'].includes(error.code)) {
    console.error(`Database is not up to date: ${error.message}`);
    throw new AppError(503, 'Database update is pending. Run supabase/add-upi-payments.sql in Supabase.');
  }

  // Anything else is unexpected: log the detail, show a general message.
  throw new Error(`Database error ${error.code ?? ''}: ${error.message}`);
}

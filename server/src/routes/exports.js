import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { allCustomers } from '../services/customers.js';
import { allPayments } from '../services/payments.js';
import { toCsv } from '../utils/csv.js';
import { todayInIndia } from '../utils/dates.js';
import { paymentQuery } from '../validators/schemas.js';

const router = Router();

const CUSTOMER_COLUMNS = [
  ['Name', (c) => c.name],
  ['Phone', (c) => c.phone],
  ['Address', (c) => c.address],
  ['Plan', (c) => c.plan?.name],
  ['Speed (Mbps)', (c) => c.plan?.speed_mbps],
  ['Monthly price (Rs)', (c) => c.monthly_price],
  ['Start date', (c) => c.start_date],
  ['Next due date', (c) => c.next_due_date],
  ['Status', (c) => c.status],
];

const PAYMENT_COLUMNS = [
  ['Payment date', (p) => p.paid_on],
  ['Customer', (p) => p.customer?.name],
  ['Phone', (p) => p.customer?.phone],
  ['Amount (Rs)', (p) => p.amount],
  ['Months', (p) => p.months],
  ['Mode', (p) => p.mode],
  ['Old due date', (p) => p.previous_due_date],
  ['New due date', (p) => p.new_due_date],
];

function sendCsv(res, name, csv) {
  res
    .type('text/csv')
    .set('Content-Disposition', `attachment; filename="netbill-${name}-${todayInIndia()}.csv"`)
    .send(csv);
}

router.get('/customers.csv', async (_req, res) => {
  sendCsv(res, 'customers', toCsv(CUSTOMER_COLUMNS, await allCustomers()));
});

router.get('/payments.csv', validate({ query: paymentQuery }), async (req, res) => {
  const { from, to, customer_id } = req.valid.query;
  sendCsv(res, 'payments', toCsv(PAYMENT_COLUMNS, await allPayments({ from, to, customer_id })));
});

export default router;

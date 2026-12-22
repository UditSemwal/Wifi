// Adds or removes sample data, to try the app before entering real customers.
//   npm run demo:add
//   npm run demo:remove
// Every sample record has a fixed ID, so removing never touches real records.
import { supabase } from '../src/config/supabase.js';
import { addDays, addMonths, dayOfMonth, todayInIndia, withDueInfo } from '../src/utils/dates.js';
import { unwrap } from '../src/utils/errors.js';

const today = todayInIndia();
const makeId = (group, n) => `00000000-0000-4000-8000-${group}${String(n).padStart(8, '0')}`;
const planId = (n) => makeId('aaaa', n);
const customerId = (n) => makeId('bbbb', n);

const PLANS = [
  { id: planId(1), name: 'Demo Basic', speed_mbps: 50, monthly_price: 499 },
  { id: planId(2), name: 'Demo Family', speed_mbps: 100, monthly_price: 799 },
  { id: planId(3), name: 'Demo Business', speed_mbps: 200, monthly_price: 1199 },
];

// due: next due date, in days from today. history: old payments to create.
// lastMonths: how many months the latest payment covered.
const CUSTOMERS = [
  { name: 'Ravi Kumar', area: 'Gali 4, Laxmi Nagar', plan: 1, due: -40, history: 4 },
  { name: 'Sunita Devi', area: 'Near Shiv Mandir', plan: 2, due: -5, history: 5 },
  { name: 'Mohammed Irfan', area: 'Shop 12, Main Market', plan: 3, due: 0, history: 3 },
  { name: 'Priya Sharma', area: 'Flat 203, Green Apartment', plan: 1, due: 2, history: 3 },
  { name: 'Amit Verma', area: 'House 45, Sector 9', plan: 2, due: 15, history: 4 },
  { name: 'Neha Gupta', area: 'House 8, Model Town', plan: 1, price: 450, due: 25, history: 2 },
  { name: 'Sanjay Yadav', area: 'Shop 3, Bus Stand Road', plan: 3, due: 80, history: 2, lastMonths: 3 },
  { name: 'Deepak Joshi', area: 'Old Colony', plan: 1, due: -75, history: 2, status: 'inactive' },
].map((sample, index) => {
  const next_due_date = addDays(today, sample.due);
  const billing_day = dayOfMonth(next_due_date);
  const totalMonths = sample.history - 1 + (sample.lastMonths ?? 1);
  return {
    history: sample.history,
    row: {
      id: customerId(index + 1),
      name: sample.name,
      phone: `600000000${index + 1}`, // Made-up numbers.
      address: `DEMO, ${sample.area}`,
      plan_id: planId(sample.plan),
      monthly_price: sample.price ?? PLANS[sample.plan - 1].monthly_price,
      start_date: addMonths(next_due_date, -totalMonths, billing_day),
      next_due_date,
      billing_day,
      status: sample.status ?? 'active',
    },
  };
});

// Past payments that lead exactly to each customer's current due date.
function buildPayments() {
  const payments = [];
  for (const { row, history } of CUSTOMERS) {
    const total = 12 * (Number(row.next_due_date.slice(0, 4)) - Number(row.start_date.slice(0, 4)))
      + Number(row.next_due_date.slice(5, 7)) - Number(row.start_date.slice(5, 7));
    let done = 0;
    for (let i = 0; i < history; i += 1) {
      const months = i === history - 1 ? total - done : 1;
      const previous = addMonths(row.start_date, done, row.billing_day);
      done += months;
      const paidLate = addDays(previous, i % 3);
      const paid_on = paidLate > today ? today : paidLate;
      const n = payments.length + 1;
      payments.push({
        id: makeId('cccc', n),
        request_id: makeId('dddd', n),
        customer_id: row.id,
        amount: row.monthly_price * months,
        months,
        paid_on,
        mode: n % 2 ? 'upi' : 'cash',
        previous_due_date: previous,
        new_due_date: addMonths(row.start_date, done, row.billing_day),
        created_at: `${paid_on}T00:00:00+05:30`,
      });
    }
  }
  return payments;
}

const COMPLAINTS = [
  { customer: 1, description: 'Internet subah se band hai.', status: 'open', notes: '', daysAgo: 0 },
  { customer: 4, description: 'Raat ko speed bahut slow aati hai.', status: 'in_progress', notes: 'Technician kal visit karega.', daysAgo: 2 },
  { customer: 5, description: 'Router ki red light jal rahi thi.', status: 'resolved', notes: 'Cable badal di, ab theek hai.', daysAgo: 6 },
].map((sample, index) => ({
  id: makeId('eeee', index + 1),
  customer_id: customerId(sample.customer),
  description: sample.description,
  status: sample.status,
  notes: sample.notes,
  created_at: `${addDays(today, -sample.daysAgo)}T00:00:00+05:30`,
  resolved_at: sample.status === 'resolved' ? `${addDays(today, 1 - sample.daysAgo)}T00:00:00+05:30` : null,
}));

const customerIds = CUSTOMERS.map(({ row }) => row.id);
const planIds = PLANS.map((plan) => plan.id);

async function remove() {
  unwrap(await supabase.from('complaints').delete().in('customer_id', customerIds));
  const claims = await supabase.from('payment_claims').delete().in('customer_id', customerIds);
  // The table is missing when add-upi-payments.sql has not been run; that is fine here.
  if (claims.error?.code !== 'PGRST205') unwrap(claims);
  unwrap(await supabase.from('payments').delete().in('customer_id', customerIds));
  unwrap(await supabase.from('customers').delete().in('id', customerIds));
  for (const plan of PLANS) {
    const { error } = await supabase.from('plans').delete().eq('id', plan.id);
    if (['23503', '23001'].includes(error?.code)) {
      console.log(`Kept "${plan.name}": one of your own customers uses it.`);
    } else {
      unwrap({ error });
    }
  }
}

async function add() {
  const found = [
    ...unwrap(await supabase.from('customers').select('id').in('id', customerIds)),
    ...unwrap(await supabase.from('plans').select('id').in('id', planIds)),
  ];
  if (found.length > 0) {
    console.log('Demo data is already there. To start fresh, run "npm run demo:remove" first.');
    return;
  }

  const payments = buildPayments();
  try {
    unwrap(await supabase.from('plans').insert(PLANS));
    unwrap(await supabase.from('customers').insert(CUSTOMERS.map(({ row }) => row)));
    unwrap(await supabase.from('payments').insert(payments));
    unwrap(await supabase.from('complaints').insert(COMPLAINTS));
  } catch (error) {
    await remove(); // Do not leave half of the data behind.
    throw error;
  }

  console.log(`\nAdded ${PLANS.length} plans, ${CUSTOMERS.length} customers, ${payments.length} payments and ${COMPLAINTS.length} complaints.\n`);
  console.table(
    CUSTOMERS.map(({ row }) => ({
      Name: row.name,
      'Next due': row.next_due_date,
      'Pending (Rs)': row.status === 'active' && row.next_due_date <= addDays(today, 3) ? withDueInfo(row, today).amount_due : 0,
      Status: row.status,
    })),
  );
  console.log('The phone numbers are made up. Do not send WhatsApp messages to them.\n');
}

try {
  if (process.argv[2] === 'add') await add();
  else if (process.argv[2] === 'remove') {
    await remove();
    console.log('Demo data removed.');
  } else console.log('Use "npm run demo:add" or "npm run demo:remove".');
} catch (error) {
  console.error(`Could not finish: ${error.message}`);
  process.exitCode = 1;
}

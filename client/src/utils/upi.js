// The standard UPI link. Opens a UPI app with the ID and amount filled in.
export function upiLink({ upiId, upiName, amount }) {
  const name = encodeURIComponent(upiName || upiId);
  return `upi://pay?pa=${upiId}&pn=${name}&am=${Number(amount).toFixed(2)}&cu=INR&tn=WiFi%20bill`;
}

// Links made on the owner's own computer do not open for anyone else.
export const isLocalSite = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);

// The customer's own page. Missing when UPI is not set up on the server.
export const payPageLink = (customer) =>
  customer.pay_token ? `${window.location.origin}/pay/${customer.pay_token}` : null;

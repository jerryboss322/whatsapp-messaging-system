import { stripe } from '../../../lib/stripe';
import dbConnect from '../../../lib/dbConnect';
import Message from '../../../models/Message';
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    const body = await buffer(req);
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) { return res.status(400).send(err.message); }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    await dbConnect();
    await Message.create({
      conversationId: session.metadata.conversationId,
      senderId: session.metadata.adminId,
      recipientId: session.metadata.buyerId,
      content: `Payment of $${session.metadata.amount} completed successfully.`,
      type: 'payment_confirmation',
      metadata: { paymentAmount: session.metadata.amount, paymentStatus: 'succeeded' }
    });
  }
  res.json({ received: true });
}
async function buffer(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}